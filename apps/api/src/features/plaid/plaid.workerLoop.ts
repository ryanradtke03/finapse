import { randomUUID } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import { limitDatabaseLocks } from "../../db/lockLimits";
import { assertEncryptionKey } from "../../lib/encryption";
import { toLoggableError } from "../../lib/errors";
import { runNextJob } from "./plaid.worker";

// Runs the bank syncs that the API saves as jobs. Used by src/worker.ts, and by
// the API itself when RUN_WORKER_IN_API is on. Any number can run at once.

const IDLE_MS = 2_000;

/** Prepare this process to run jobs. Call it before the first query. */
export function prepareWorker(): void {
  // With a bad key, no access token can be read, and every job would be marked
  // as failed for good.
  assertEncryptionKey();
  limitDatabaseLocks();

  // If a worker freezes for over a minute while saving, Postgres has ended its
  // transaction by the time it wakes. Prisma then throws from a timer, and the
  // sync may never end. Stop, as if it had crashed: the job is taken over later.
  // Node would exit here anyway, but could print an error that holds a secret.
  process.on("unhandledRejection", (err) => {
    console.error("[worker] can't continue:", toLoggableError(err));
    process.exit(1);
  });
}

/**
 * Run jobs until `stopping` is aborted. Resolves once the current job, if there
 * is one, has ended.
 */
export async function runWorker(stopping: AbortSignal): Promise<void> {
  // Must be different for every worker, or two could both believe they hold the
  // same job.
  const workerId = `${process.pid}-${randomUUID()}`;
  console.log("[worker] started", { workerId });

  while (!stopping.aborted) {
    let worked = false;
    try {
      worked = await runNextJob(workerId, stopping);
    } catch (err) {
      // Such as the database being down. Keep going, and try again shortly.
      console.error("[worker] failed", toLoggableError(err));
    }
    if (!worked) await idle(stopping);
  }

  console.log("[worker] stopped");
}

async function idle(stopping: AbortSignal) {
  // Stopping ends the wait early by rejecting it.
  await sleep(IDLE_MS, undefined, { signal: stopping }).catch(() => {});
}
