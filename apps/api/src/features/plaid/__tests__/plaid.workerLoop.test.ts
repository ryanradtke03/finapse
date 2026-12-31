import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../plaid.worker", () => ({ runNextJob: vi.fn() }));

import { runNextJob } from "../plaid.worker";
import { runWorker } from "../plaid.workerLoop";

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, "log").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("runWorker", () => {
  it("finishes the current job before it stops, then takes no more", async () => {
    let finishJob!: (worked: boolean) => void;
    vi.mocked(runNextJob).mockReturnValue(
      new Promise((resolve) => (finishJob = resolve)),
    );
    const stopping = new AbortController();
    const stopped = vi.fn();
    const worker = runWorker(stopping.signal).then(stopped);

    stopping.abort();
    await new Promise((resolve) => setImmediate(resolve));
    expect(stopped).not.toHaveBeenCalled();

    finishJob(true);
    await worker;
    expect(runNextJob).toHaveBeenCalledOnce();
  });

  it("stops at once when it's idle", async () => {
    vi.mocked(runNextJob).mockResolvedValue(false);
    const stopping = new AbortController();
    const worker = runWorker(stopping.signal);
    await new Promise((resolve) => setImmediate(resolve));

    const start = Date.now();
    stopping.abort();
    await worker;
    expect(Date.now() - start).toBeLessThan(1_000);
  });

  it("carries on after an error", async () => {
    const stopping = new AbortController();
    vi.mocked(runNextJob)
      .mockRejectedValueOnce(new Error("database is down"))
      .mockImplementationOnce(async () => {
        stopping.abort();
        return true;
      });

    await runWorker(stopping.signal);
    expect(runNextJob).toHaveBeenCalledTimes(2);
  });
});
