import { randomUUID } from "node:crypto";
import { Prisma, type SyncJobStatus } from "@prisma/client";
import { prisma } from "../../db/prisma";

// Bank syncs waiting to be run by the worker (see docs/specs/bank-sync-queue).
// All times come from the database's clock, so workers never have to agree on
// the time.

export const MAX_ATTEMPTS = 5;

// How long a worker can go without renewing a job before another takes it over.
const LOCK_SECONDS = 30;

export type SyncJobClaim = {
  id: string;
  plaidItemId: string;
  /** Counts this one, so it's 1 on the first try. */
  attempts: number;
};

// Plaid sends a new bank's older transactions some time after its recent ones.
const FOLLOW_UP_SECONDS = 5 * 60;

// run_after holds whole milliseconds. Postgres would round now() to the nearest
// one, so a new job could be due slightly in the future.
const DUE_NOW = Prisma.sql`date_trunc('milliseconds', now())`;

// Saves a waiting sync job for a bank. If one is already waiting, there is no
// need for another, but a follow-up set for later is brought forward to now. A
// job waiting to retry keeps its delay. Pass a transaction's client to save the
// job together with other changes.
export async function enqueueSync(
  plaidItemId: string,
  client: Prisma.TransactionClient = prisma,
): Promise<void> {
  await client.$executeRaw`
    INSERT INTO sync_jobs (id, plaid_item_id, run_after, updated_at)
    VALUES (${randomUUID()}, ${plaidItemId}, ${DUE_NOW}, now())
    ON CONFLICT (plaid_item_id) WHERE status = 'WAITING'
    DO UPDATE SET run_after = ${DUE_NOW}, updated_at = now()
    WHERE sync_jobs.attempts = 0 AND sync_jobs.run_after > now()
  `;
}

/**
 * Take the next job that is due, or one whose worker stopped renewing it.
 * SKIP LOCKED keeps two workers from taking the same row, and NOT EXISTS keeps
 * a bank's next job waiting until its running one ends.
 */
export async function claimSyncJob(
  workerId: string,
): Promise<SyncJobClaim | null> {
  const [job] = await prisma.$queryRaw<SyncJobClaim[]>`
    UPDATE sync_jobs
    SET status = 'RUNNING',
        attempts = attempts + 1,
        locked_by = ${workerId},
        locked_until = now() + make_interval(secs => ${LOCK_SECONDS}),
        updated_at = now()
    WHERE id = (
      SELECT j.id
      FROM sync_jobs j
      WHERE (
          j.status = 'WAITING'
          AND j.run_after <= now()
          AND NOT EXISTS (
            SELECT 1
            FROM sync_jobs r
            WHERE r.plaid_item_id = j.plaid_item_id
              AND r.status = 'RUNNING'
          )
        )
        OR (
          j.status = 'RUNNING'
          AND j.locked_until < now()
          AND j.attempts < ${MAX_ATTEMPTS}
        )
      ORDER BY j.run_after
      LIMIT 1
      FOR UPDATE SKIP LOCKED
    )
    RETURNING id, plaid_item_id AS "plaidItemId", attempts
  `;
  return job ?? null;
}

/** Fail jobs whose worker disappeared during their last attempt. */
export async function failAbandonedJobs(): Promise<number> {
  return prisma.$executeRaw`
    UPDATE sync_jobs
    SET status = 'FAILED',
        last_error = 'Worker stopped responding',
        updated_at = now()
    WHERE status = 'RUNNING'
      AND attempts >= ${MAX_ATTEMPTS}
      AND locked_until < now()
  `;
}

// The functions below return false when the worker no longer holds the job:
// another one took it over, or the bank was removed. It must then leave the job
// alone.

const heldBy = (jobId: string, workerId: string) =>
  Prisma.sql`id = ${jobId} AND status = 'RUNNING' AND locked_by = ${workerId}`;

export async function renewSyncJob(
  jobId: string,
  workerId: string,
): Promise<boolean> {
  const changed = await prisma.$executeRaw`
    UPDATE sync_jobs
    SET locked_until = now() + make_interval(secs => ${LOCK_SECONDS}),
        updated_at = now()
    WHERE ${heldBy(jobId, workerId)}
  `;
  return changed > 0;
}

/**
 * Mark a job as done. A bank's first one also saves a follow-up, in the same
 * transaction, to pick up the older transactions.
 */
export async function finishSyncJob(
  jobId: string,
  workerId: string,
): Promise<boolean> {
  return prisma.$transaction(async (tx) => {
    const changed = await tx.$executeRaw`
      UPDATE sync_jobs
      SET status = 'DONE', last_error = NULL, updated_at = now()
      WHERE ${heldBy(jobId, workerId)}
    `;
    if (changed === 0) return false;

    await tx.$executeRaw`
      INSERT INTO sync_jobs (id, plaid_item_id, run_after, updated_at)
      SELECT ${randomUUID()}, j.plaid_item_id,
             now() + make_interval(secs => ${FOLLOW_UP_SECONDS}), now()
      FROM sync_jobs j
      WHERE j.id = ${jobId}
        AND NOT EXISTS (
          SELECT 1
          FROM sync_jobs d
          WHERE d.plaid_item_id = j.plaid_item_id
            AND d.status = 'DONE'
            AND d.id <> j.id
        )
      ON CONFLICT DO NOTHING
    `;
    return true;
  });
}

export async function failSyncJob(
  jobId: string,
  workerId: string,
  reason: string,
): Promise<boolean> {
  const changed = await prisma.$executeRaw`
    UPDATE sync_jobs
    SET status = 'FAILED', last_error = ${reason}, updated_at = now()
    WHERE ${heldBy(jobId, workerId)}
  `;
  return changed > 0;
}

export type RetryResult =
  | "waiting"
  /** The worker no longer holds the job. */
  | "lost"
  /** Not changed, because a newer job is already waiting for the same bank. */
  | "newer-job-waiting";

/** Put a job back in the queue, to run again in `delaySeconds`. */
export async function retrySyncJobLater(
  jobId: string,
  workerId: string,
  delaySeconds: number,
  reason: string,
): Promise<RetryResult> {
  try {
    const changed = await prisma.$executeRaw`
      UPDATE sync_jobs
      SET status = 'WAITING',
          run_after = now() + make_interval(secs => ${delaySeconds}),
          last_error = ${reason},
          locked_by = NULL,
          locked_until = NULL,
          updated_at = now()
      WHERE ${heldBy(jobId, workerId)}
    `;
    return changed > 0 ? "waiting" : "lost";
  } catch (err) {
    // Only one job per bank can wait. A webhook may have added one during the
    // sync, and checking first would leave a gap for it to slip into.
    if (isUniqueViolation(err)) return "newer-job-waiting";
    throw err;
  }
}

// Prisma reports a failed raw query as P2010, with Postgres's own code inside.
function isUniqueViolation(err: unknown): boolean {
  if (!(err instanceof Prisma.PrismaClientKnownRequestError)) return false;
  const meta = err.meta as
    | { driverAdapterError?: { cause?: { originalCode?: string } } }
    | undefined;
  return meta?.driverAdapterError?.cause?.originalCode === "23505";
}

/**
 * How long to wait before the next attempt: up to 30 seconds after the first
 * one, doubling each time. The random part spreads out jobs that failed
 * together.
 */
export function getRetryDelaySeconds(attempts: number): number {
  const longest = 30 * 2 ** (attempts - 1);
  return longest * (0.5 + Math.random() * 0.5);
}

/** What is in the queue, and why each failed job failed, newest first. */
export async function getQueueSummary() {
  const groups = await prisma.syncJob.groupBy({
    by: ["status"],
    _count: true,
  });
  const count = (status: SyncJobStatus) =>
    groups.find((group) => group.status === status)?._count ?? 0;

  const failed = await prisma.syncJob.findMany({
    where: { status: "FAILED" },
    orderBy: { updatedAt: "desc" },
    include: { plaidItem: { select: { institutionName: true } } },
  });

  return {
    counts: {
      WAITING: count("WAITING"),
      RUNNING: count("RUNNING"),
      DONE: count("DONE"),
      FAILED: count("FAILED"),
    },
    failed: failed.map((job) => ({
      bank: job.plaidItem.institutionName ?? "Unknown bank",
      failedAt: job.updatedAt,
      attempts: job.attempts,
      reason: job.lastError ?? "No reason saved",
    })),
  };
}
