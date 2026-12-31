import "./config/env";
import { randomUUID } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import { limitDatabaseLocks } from "./db/lockLimits";
import { prisma } from "./db/prisma";
import { runNextJob } from "./features/plaid/plaid.worker";
import { assertEncryptionKey } from "./lib/encryption";
import { toLoggableError } from "./lib/errors";

// Runs the bank syncs that the API saves as jobs. Separate from the API, so a
// sync survives either one crashing. Any number of workers can run at once.

const IDLE_MS = 2_000;

// Must be different for every process, or two workers could both believe they
// hold the same job.
const workerId = `${process.pid}-${randomUUID()}`;

// Aborted when the worker is told to stop. It then finishes its current job.
const stopping = new AbortController();

function stop(signal: NodeJS.Signals) {
  // Ctrl+C can arrive twice: from the terminal, and passed on by npm.
  if (stopping.signal.aborted) return;
  console.log(`[worker] ${signal} received, finishing the current job`);
  stopping.abort();
}

async function start() {
  // With a bad key, no access token can be read, and every job would be marked
  // as failed for good.
  assertEncryptionKey();
  limitDatabaseLocks();

  // If a worker freezes for over a minute while saving, Postgres has ended its
  // transaction by the time it wakes. Prisma then throws from a timer, and the
  // sync may never end. Stop, as if it had crashed: another worker has the job.
  process.on("unhandledRejection", (err) => {
    console.error("[worker] can't continue:", toLoggableError(err));
    process.exit(1);
  });

  process.on("SIGTERM", stop);
  process.on("SIGINT", stop);
  console.log("[worker] started", { workerId });

  while (!stopping.signal.aborted) {
    let worked = false;
    try {
      worked = await runNextJob(workerId, stopping.signal);
    } catch (err) {
      // Such as the database being down. Keep going, and try again shortly.
      console.error("[worker] failed", toLoggableError(err));
    }
    if (!worked) await idle();
  }

  await prisma.$disconnect();
  console.log("[worker] stopped");
}

async function idle() {
  // Stopping ends the wait early by rejecting it.
  await sleep(IDLE_MS, undefined, { signal: stopping.signal }).catch(() => {});
}

start().then(
  () => process.exit(0),
  (err) => {
    console.error("[worker] can't start:", toLoggableError(err));
    process.exit(1);
  },
);
