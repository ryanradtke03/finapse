import { prisma } from "../../db/prisma";
import { toLoggableError } from "../../lib/errors";
import {
  claimSyncJob,
  failAbandonedJobs,
  finishSyncJob,
  getRetryDelaySeconds,
  MAX_ATTEMPTS,
  renewSyncJob,
  retrySyncJobLater,
  type SyncJobClaim,
} from "./plaid.jobs";
import { syncTransactions } from "./plaid.service";

// A third of the time a worker may hold a job without renewing it, so one
// failed renewal still leaves another chance.
const RENEW_EVERY_MS = 10_000;

/**
 * Take one job and run it. Returns false if there was nothing to do. Throws if
 * the database can't be reached. A job that was already taken then stays
 * RUNNING, and is taken over once its worker stops renewing it.
 */
export async function runNextJob(workerId: string): Promise<boolean> {
  const abandoned = await failAbandonedJobs();
  if (abandoned > 0) {
    console.warn("[worker] failed jobs that ran out of attempts", abandoned);
  }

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
  const bank = await prisma.plaidItem.findUnique({
    where: { id: job.plaidItemId },
    select: { userId: true },
  });
  // Removing a bank deletes its jobs, so there is nothing left to update.
  if (!bank) return "bank removed";

  await syncTransactions(bank.userId, job.plaidItemId);

  if (job.attempts < MAX_ATTEMPTS && (await isPlaidStillPreparing(job))) {
    const result = await retrySyncJobLater(
      job.id,
      workerId,
      getRetryDelaySeconds(job.attempts),
      "Plaid hasn't prepared this bank's transactions yet",
    );
    // A newer job will do the next try, so this one is finished.
    if (result !== "newer-job-waiting") {
      return result === "lost" ? "lost to another worker" : "trying again later";
    }
  }

  const finished = await finishSyncJob(job.id, workerId);
  return finished ? "done" : "lost to another worker";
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
