import "./config/env";
import { randomUUID } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import { runNextJob } from "./features/plaid/plaid.worker";
import { assertEncryptionKey } from "./lib/encryption";
import { toLoggableError } from "./lib/errors";

// Runs the bank syncs that the API saves as jobs. Separate from the API, so a
// sync survives either one crashing. Any number of workers can run at once.

const IDLE_MS = 2_000;

// Must be different for every process, or two workers could both believe they
// hold the same job.
const workerId = `${process.pid}-${randomUUID()}`;

async function start() {
  // With a bad key, no access token can be read, and every job would be marked
  // as failed for good.
  assertEncryptionKey();

  console.log("[worker] started", { workerId });

  for (;;) {
    let worked = false;
    try {
      worked = await runNextJob(workerId);
    } catch (err) {
      // Such as the database being down. Keep going, and try again shortly.
      console.error("[worker] failed", toLoggableError(err));
    }
    if (!worked) await sleep(IDLE_MS);
  }
}

start().catch((err) => {
  console.error("[worker] can't start:", toLoggableError(err));
  process.exit(1);
});
