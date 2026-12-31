import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { prisma } = vi.hoisted(() => ({
  prisma: { plaidItem: { findUnique: vi.fn() } },
}));
vi.mock("../../../db/prisma", () => ({ prisma }));
vi.mock("../plaid.service", () => ({ syncTransactions: vi.fn() }));
vi.mock("../plaid.jobs", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../plaid.jobs")>()),
  claimSyncJob: vi.fn(),
  failAbandonedJobs: vi.fn(),
  finishSyncJob: vi.fn(),
  renewSyncJob: vi.fn(),
  retrySyncJobLater: vi.fn(),
}));

import {
  claimSyncJob,
  failAbandonedJobs,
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

  vi.mocked(failAbandonedJobs).mockResolvedValue(0);
  vi.mocked(claimSyncJob).mockResolvedValue(job);
  vi.mocked(finishSyncJob).mockResolvedValue(true);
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

    await expect(runNextJob("worker-1")).rejects.toThrow("Plaid is down");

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
