import { prisma } from "../../db/prisma";
import { decrypt } from "../../lib/encryption";
import { toLoggableError } from "../../lib/errors";
import {
  claimSyncJob,
  failAbandonedJobs,
  failSyncJob,
  finishSyncJob,
  getRetryDelaySeconds,
  MAX_ATTEMPTS,
  renewSyncJob,
  retrySyncJobLater,
  type SyncJobClaim,
} from "./plaid.jobs";
import { syncTransactions } from "./plaid.service";
import { AccessTokenError, describeSyncError } from "./plaid.syncErrors";

// A third of the time a worker may hold a job without renewing it, so one
// failed renewal still leaves another chance.
const RENEW_EVERY_MS = 10_000;

// Another worker took the job over, or the bank was removed along with its jobs.
const LOST = "no longer held";

/**
 * Take one job and run it. Returns false if there was nothing to do. Throws if
 * the database can't be reached. A job that was already taken then stays
 * RUNNING, and is taken over once its worker stops renewing it. Aborting
 * `stopping` keeps it from taking a job, but never interrupts one.
 */
export async function runNextJob(
  workerId: string,
  stopping?: AbortSignal,
): Promise<boolean> {
  const abandoned = await failAbandonedJobs();
  if (abandoned > 0) {
    console.warn("[worker] failed jobs that ran out of attempts", abandoned);
  }

  if (stopping?.aborted) return false;
  const job = await claimSyncJob(workerId);
  if (!job) return false;

  const log = { jobId: job.id, plaidItemId: job.plaidItemId };
  console.log("[worker] job started", { ...log, attempt: job.attempts });

  const stopRenewing = startRenewing(job, workerId);
  let outcome: string;
  try {
    outcome = await runJob(job, workerId);
  } finally {
    stopRenewing();
  }

  console.log("[worker] job ended", { ...log, outcome });
  return true;
}

async function runJob(job: SyncJobClaim, workerId: string): Promise<string> {
  try {
    await syncBank(job.plaidItemId);
  } catch (err) {
    return handleFailure(job, workerId, err);
  }

  if (job.attempts < MAX_ATTEMPTS && (await isPlaidStillPreparing(job))) {
    const result = await retrySyncJobLater(
      job.id,
      workerId,
      getRetryDelaySeconds(job.attempts),
      "Plaid hasn't prepared this bank's transactions yet",
    );
    if (result === "waiting") return "trying again later";
    if (result === "lost") return LOST;
    // Otherwise a newer job will do the next try, so this one is finished.
  }

  return (await finishSyncJob(job.id, workerId)) ? "done" : LOST;
}

async function syncBank(plaidItemId: string): Promise<void> {
  const bank = await prisma.plaidItem.findUnique({
    where: { id: plaidItemId },
    select: { userId: true, accessToken: true },
  });
  if (!bank) throw Object.assign(new Error("Item not found"), { status: 404 });

  // syncTransactions decrypts the token too, but its error looks like any
  // other. The key was checked when the worker started, so a failure here means
  // the token itself is bad.
  try {
    decrypt(bank.accessToken);
  } catch {
    throw new AccessTokenError();
  }

  await syncTransactions(bank.userId, plaidItemId);
}

async function handleFailure(
  job: SyncJobClaim,
  workerId: string,
  err: unknown,
): Promise<string> {
  const { permanent, reason } = describeSyncError(err);
  console.error("[worker] sync failed", {
    jobId: job.id,
    attempt: job.attempts,
    permanent,
    reason,
  });

  if (permanent || job.attempts >= MAX_ATTEMPTS) {
    return (await failSyncJob(job.id, workerId, reason)) ? "failed" : LOST;
  }

  const result = await retrySyncJobLater(
    job.id,
    workerId,
    getRetryDelaySeconds(job.attempts),
    reason,
  );
  if (result === "waiting") return "trying again later";
  if (result === "lost") return LOST;

  const failed = await failSyncJob(
    job.id,
    workerId,
    `${reason}. A newer job replaced this one.`,
  );
  return failed ? "replaced by a newer job" : LOST;
}

// Right after a bank is connected, Plaid can answer with no transactions and an
// empty cursor. syncTransactions saves that cursor, and any later sync replaces
// it with a real one.
async function isPlaidStillPreparing(job: SyncJobClaim): Promise<boolean> {
  const bank = await prisma.plaidItem.findUnique({
    where: { id: job.plaidItemId },
    select: { transactionCursor: true },
  });
  return bank !== null && !bank.transactionCursor;
}

function startRenewing(job: SyncJobClaim, workerId: string): () => void {
  const timer = setInterval(() => {
    renewSyncJob(job.id, workerId).then(
      (held) => {
        if (held) return;
        clearInterval(timer);
        console.warn("[worker] no longer holds the job", { jobId: job.id });
      },
      (err) =>
        console.error("[worker] renewing failed", {
          jobId: job.id,
          err: toLoggableError(err),
        }),
    );
  }, RENEW_EVERY_MS);
  return () => clearInterval(timer);
}
