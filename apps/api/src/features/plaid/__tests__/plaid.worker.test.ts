import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { prisma } = vi.hoisted(() => ({
  prisma: { plaidItem: { findUnique: vi.fn() } },
}));
vi.mock("../../../db/prisma", () => ({ prisma }));
vi.mock("../../../lib/encryption", () => ({ decrypt: vi.fn() }));
vi.mock("../plaid.service", () => ({ syncTransactions: vi.fn() }));
vi.mock("../plaid.jobs", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../plaid.jobs")>()),
  claimSyncJob: vi.fn(),
  failAbandonedJobs: vi.fn(),
  failSyncJob: vi.fn(),
  finishSyncJob: vi.fn(),
  renewSyncJob: vi.fn(),
  retrySyncJobLater: vi.fn(),
}));

import { decrypt } from "../../../lib/encryption";
import {
  claimSyncJob,
  failAbandonedJobs,
  failSyncJob,
  finishSyncJob,
  getRetryDelaySeconds,
  renewSyncJob,
  retrySyncJobLater,
} from "../plaid.jobs";
import { syncTransactions } from "../plaid.service";
import { runNextJob } from "../plaid.worker";

const job = { id: "job-1", plaidItemId: "item-1", attempts: 1 };
const syncResult = { added: 0, modified: 0, removed: 0 };

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, "log").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});

  vi.mocked(failAbandonedJobs).mockResolvedValue(0);
  vi.mocked(claimSyncJob).mockResolvedValue(job);
  vi.mocked(finishSyncJob).mockResolvedValue(true);
  vi.mocked(failSyncJob).mockResolvedValue(true);
  vi.mocked(renewSyncJob).mockResolvedValue(true);
  vi.mocked(retrySyncJobLater).mockResolvedValue("waiting");
  vi.mocked(syncTransactions).mockResolvedValue(syncResult);
  prisma.plaidItem.findUnique.mockResolvedValue({
    userId: "user-1",
    transactionCursor: "cursor-1",
  });
});

afterEach(() => vi.useRealTimers());

describe("runNextJob", () => {
  it("syncs the job's bank and finishes the job", async () => {
    await expect(runNextJob("worker-1")).resolves.toBe(true);

    expect(syncTransactions).toHaveBeenCalledExactlyOnceWith("user-1", "item-1");
    expect(finishSyncJob).toHaveBeenCalledExactlyOnceWith("job-1", "worker-1");
    expect(retrySyncJobLater).not.toHaveBeenCalled();
  });

  it("reports when there is nothing to do", async () => {
    vi.mocked(claimSyncJob).mockResolvedValue(null);

    await expect(runNextJob("worker-1")).resolves.toBe(false);
    expect(syncTransactions).not.toHaveBeenCalled();
  });

  it("takes no job once it's told to stop", async () => {
    const stopping = new AbortController();
    // The signal can arrive while the cleanup is running.
    vi.mocked(failAbandonedJobs).mockImplementation(async () => {
      stopping.abort();
      return 0;
    });

    await expect(runNextJob("worker-1", stopping.signal)).resolves.toBe(false);
    expect(claimSyncJob).not.toHaveBeenCalled();
  });

  describe("when Plaid hasn't prepared the bank yet", () => {
    beforeEach(() =>
      prisma.plaidItem.findUnique.mockResolvedValue({
        userId: "user-1",
        transactionCursor: "",
      }),
    );

    it("tries again later", async () => {
      await runNextJob("worker-1");

      expect(retrySyncJobLater).toHaveBeenCalledOnce();
      expect(finishSyncJob).not.toHaveBeenCalled();
    });

    it("finishes after the last attempt", async () => {
      vi.mocked(claimSyncJob).mockResolvedValue({ ...job, attempts: 5 });

      await runNextJob("worker-1");

      expect(retrySyncJobLater).not.toHaveBeenCalled();
      expect(finishSyncJob).toHaveBeenCalledOnce();
    });

    it("finishes when a newer job is already waiting", async () => {
      vi.mocked(retrySyncJobLater).mockResolvedValue("newer-job-waiting");

      await runNextJob("worker-1");

      expect(finishSyncJob).toHaveBeenCalledOnce();
    });
  });

  describe("when the sync fails", () => {
    const outage = Object.assign(new Error("Request failed"), {
      isAxiosError: true,
      response: { status: 503 },
    });

    it("tries again later after a temporary error", async () => {
      vi.mocked(syncTransactions).mockRejectedValue(outage);

      await runNextJob("worker-1");

      expect(retrySyncJobLater).toHaveBeenCalledExactlyOnceWith(
        "job-1",
        "worker-1",
        expect.any(Number),
        "Plaid returned 503",
      );
      expect(failSyncJob).not.toHaveBeenCalled();
    });

    it("gives up after the last attempt", async () => {
      vi.mocked(syncTransactions).mockRejectedValue(outage);
      vi.mocked(claimSyncJob).mockResolvedValue({ ...job, attempts: 5 });

      await runNextJob("worker-1");

      expect(retrySyncJobLater).not.toHaveBeenCalled();
      expect(failSyncJob).toHaveBeenCalledOnce();
    });

    it("gives up at once when the access token can't be decrypted", async () => {
      vi.mocked(decrypt).mockImplementation(() => {
        throw new Error("bad token");
      });

      await runNextJob("worker-1");

      expect(syncTransactions).not.toHaveBeenCalled();
      expect(retrySyncJobLater).not.toHaveBeenCalled();
      expect(failSyncJob).toHaveBeenCalledOnce();
    });

    it("leaves the next try to a newer job that is already waiting", async () => {
      vi.mocked(syncTransactions).mockRejectedValue(outage);
      vi.mocked(retrySyncJobLater).mockResolvedValue("newer-job-waiting");

      await runNextJob("worker-1");

      expect(failSyncJob).toHaveBeenCalledExactlyOnceWith(
        "job-1",
        "worker-1",
        expect.stringContaining("A newer job replaced this one"),
      );
    });
  });

  it("renews the job every 10 seconds until the sync ends", async () => {
    vi.useFakeTimers();
    let endSync = () => {};
    vi.mocked(syncTransactions).mockReturnValue(
      new Promise((resolve) => (endSync = () => resolve(syncResult))),
    );

    const run = runNextJob("worker-1");
    await vi.advanceTimersByTimeAsync(25_000);
    expect(renewSyncJob).toHaveBeenCalledTimes(2);

    endSync();
    await run;
    await vi.advanceTimersByTimeAsync(60_000);
    expect(renewSyncJob).toHaveBeenCalledTimes(2);
  });

  it("stops renewing when the sync throws", async () => {
    vi.useFakeTimers();
    vi.mocked(syncTransactions).mockRejectedValue(new Error("Plaid is down"));

    await runNextJob("worker-1");

    await vi.advanceTimersByTimeAsync(60_000);
    expect(renewSyncJob).not.toHaveBeenCalled();
    expect(finishSyncJob).not.toHaveBeenCalled();
  });
});

describe("getRetryDelaySeconds", () => {
  afterEach(() => vi.restoreAllMocks());

  it.each([
    [1, 15, 30],
    [2, 30, 60],
    [3, 60, 120],
    [4, 120, 240],
  ])("after attempt %i waits %i to %i seconds", (attempts, min, max) => {
    const random = vi.spyOn(Math, "random");
    random.mockReturnValue(0);
    expect(getRetryDelaySeconds(attempts)).toBe(min);
    random.mockReturnValue(1);
    expect(getRetryDelaySeconds(attempts)).toBe(max);
  });
});
