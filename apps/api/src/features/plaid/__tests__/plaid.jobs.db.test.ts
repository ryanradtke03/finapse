import { describe, expect, it, vi } from "vitest";
import { prisma } from "../../../db/prisma";
import { createBank, expireJob, getJobs } from "../../../testing/db";
import {
  claimSyncJob,
  enqueueSync,
  failAbandonedJobs,
  failSyncJob,
  finishSyncJob,
  getQueueSummary,
  renewSyncJob,
  retrySyncJobLater,
} from "../plaid.jobs";

async function claimNewJob(workerId: string) {
  const bank = await createBank();
  await enqueueSync(bank.id);
  const job = await claimSyncJob(workerId);
  return { bank, job: job! };
}

const secondsFromNow = (date: Date) => (date.getTime() - Date.now()) / 1000;

describe("claimSyncJob", () => {
  it("gives each job to one worker, however many ask at once", async () => {
    const banks = await Promise.all(Array.from({ length: 5 }, createBank));
    await Promise.all(banks.map((bank) => enqueueSync(bank.id)));

    const claims = await Promise.all(
      Array.from({ length: 8 }, (_, i) => claimSyncJob(`worker-${i}`)),
    );

    // A worker can come away empty-handed when another holds the row it tried,
    // so count what was claimed, not how many workers got something.
    const ids = claims.flatMap((job) => (job ? [job.id] : []));
    expect(ids.length).toBeGreaterThan(0);
    expect(new Set(ids).size).toBe(ids.length);
    const attempts = await prisma.syncJob.findMany({
      select: { attempts: true },
    });
    expect(attempts.filter((job) => job.attempts > 0)).toHaveLength(ids.length);
    expect(attempts.every((job) => job.attempts <= 1)).toBe(true);
  });

  it("leaves a bank's waiting job alone until its running one ends (G2.3)", async () => {
    const { bank, job } = await claimNewJob("worker-a");
    await enqueueSync(bank.id);

    await expect(claimSyncJob("worker-b")).resolves.toBeNull();

    await finishSyncJob(job.id, "worker-a");
    await expect(claimSyncJob("worker-b")).resolves.toMatchObject({
      plaidItemId: bank.id,
      attempts: 1,
    });
  });

  it("waits until a job is due", async () => {
    const { job } = await claimNewJob("worker-a");
    await retrySyncJobLater(job.id, "worker-a", 60, "Plaid is down");

    await expect(claimSyncJob("worker-a")).resolves.toBeNull();
  });

  it("takes over a job whose deadline has passed, but not before", async () => {
    const { job } = await claimNewJob("worker-a");
    await expect(claimSyncJob("worker-b")).resolves.toBeNull();

    await expireJob(job.id);

    await expect(claimSyncJob("worker-b")).resolves.toMatchObject({
      id: job.id,
      attempts: 2,
    });
  });
});

describe("a worker that lost its job (G2.2)", () => {
  it.each([
    ["renew", (id: string) => renewSyncJob(id, "worker-a"), false],
    ["finish", (id: string) => finishSyncJob(id, "worker-a"), false],
    ["fail", (id: string) => failSyncJob(id, "worker-a", "x"), false],
    [
      "retry",
      (id: string) => retrySyncJobLater(id, "worker-a", 1, "x"),
      "lost",
    ],
  ])("can't %s it", async (_name, change, result) => {
    const { bank, job } = await claimNewJob("worker-a");
    await expireJob(job.id);
    await claimSyncJob("worker-b");
    const before = await getJobs(bank.id);

    await expect(change(job.id)).resolves.toBe(result);

    await expect(getJobs(bank.id)).resolves.toEqual(before);
  });
});

describe("renewSyncJob", () => {
  it("moves the deadline to 30 seconds from now", async () => {
    const { bank, job } = await claimNewJob("worker-a");
    await expireJob(job.id);

    await expect(renewSyncJob(job.id, "worker-a")).resolves.toBe(true);

    const [saved] = await getJobs(bank.id);
    expect(secondsFromNow(saved.lockedUntil!)).toBeGreaterThan(25);
    expect(secondsFromNow(saved.lockedUntil!)).toBeLessThan(35);
  });
});

describe("enqueueSync", () => {
  it("saves one waiting job for ten requests at once (G6.1)", async () => {
    const bank = await createBank();

    await Promise.all(Array.from({ length: 10 }, () => enqueueSync(bank.id)));

    await expect(getJobs(bank.id)).resolves.toMatchObject([
      { status: "WAITING" },
    ]);
  });

  it("saves a job that is due at once", async () => {
    // now() stays the same within a transaction. Repeated, because a rounding
    // mistake would only show about half the time.
    for (let i = 0; i < 20; i++) {
      const bank = await createBank();
      const [job] = await prisma.$transaction(async (tx) => {
        await enqueueSync(bank.id, tx);
        return tx.$queryRaw<{ due: boolean }[]>`
          SELECT run_after <= now() AS due FROM sync_jobs
          WHERE plaid_item_id = ${bank.id}
        `;
      });
      expect(job.due).toBe(true);
    }
  });

  it("doesn't cut short the wait before a retry", async () => {
    const { bank, job } = await claimNewJob("worker-a");
    await retrySyncJobLater(job.id, "worker-a", 60, "Plaid is down");

    await enqueueSync(bank.id);

    const jobs = await getJobs(bank.id);
    expect(jobs).toHaveLength(1);
    expect(secondsFromNow(jobs[0].runAfter)).toBeGreaterThan(50);
  });
});

describe("finishSyncJob", () => {
  it("saves a follow-up after a bank's first job only (G5.7)", async () => {
    const { bank, job } = await claimNewJob("worker-a");
    await finishSyncJob(job.id, "worker-a");

    let jobs = await getJobs(bank.id);
    expect(jobs.map((j) => j.status)).toEqual(["DONE", "WAITING"]);
    expect(secondsFromNow(jobs[1].runAfter)).toBeGreaterThan(290);

    // A webhook brings the follow-up forward instead of waiting for it.
    await enqueueSync(bank.id);
    const followUp = await claimSyncJob("worker-a");
    expect(followUp?.id).toBe(jobs[1].id);
    await finishSyncJob(followUp!.id, "worker-a");

    jobs = await getJobs(bank.id);
    expect(jobs.map((j) => j.status)).toEqual(["DONE", "DONE"]);
  });
});

describe("retrySyncJobLater", () => {
  it("steps aside for a newer job that is already waiting (G6.3)", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { bank, job } = await claimNewJob("worker-a");
    await enqueueSync(bank.id);

    await expect(
      retrySyncJobLater(job.id, "worker-a", 30, "Plaid is down"),
    ).resolves.toBe("newer-job-waiting");

    const jobs = await getJobs(bank.id);
    expect(jobs.map((j) => j.status)).toEqual(["RUNNING", "WAITING"]);
  });
});

describe("failAbandonedJobs", () => {
  it("fails a job abandoned on its last attempt, and no other (G4.2)", async () => {
    const last = await claimNewJob("worker-a");
    await prisma.syncJob.update({
      where: { id: last.job.id },
      data: { attempts: 5 },
    });
    await expireJob(last.job.id);
    const earlier = await claimNewJob("worker-a");
    await expireJob(earlier.job.id);

    await expect(failAbandonedJobs()).resolves.toBe(1);

    await expect(getJobs(last.bank.id)).resolves.toMatchObject([
      { status: "FAILED", lastError: "Worker stopped responding" },
    ]);
    await expect(getJobs(earlier.bank.id)).resolves.toMatchObject([
      { status: "RUNNING" },
    ]);
  });
});

describe("getQueueSummary", () => {
  it("counts jobs by status and lists why jobs failed (G7.1)", async () => {
    const failed = await claimNewJob("worker-a");
    await failSyncJob(failed.job.id, "worker-a", "Plaid returned 500");
    await claimNewJob("worker-a");
    await enqueueSync((await createBank()).id);

    await expect(getQueueSummary()).resolves.toMatchObject({
      counts: { WAITING: 1, RUNNING: 1, DONE: 0, FAILED: 1 },
      failed: [
        { bank: "Test Bank", attempts: 1, reason: "Plaid returned 500" },
      ],
    });
  });
});
