import "./config/env";
import { prisma } from "./db/prisma";
import { prepareWorker, runWorker } from "./features/plaid/plaid.workerLoop";
import { toLoggableError } from "./lib/errors";

// The worker as its own process, so a sync survives either it or the API
// crashing.

// Aborted when the worker is told to stop. It then finishes its current job.
const stopping = new AbortController();

function stop(signal: NodeJS.Signals) {
  // Ctrl+C can arrive twice: from the terminal, and passed on by npm.
  if (stopping.signal.aborted) return;
  console.log(`[worker] ${signal} received, finishing the current job`);
  stopping.abort();
}

async function start() {
  prepareWorker();
  process.on("SIGTERM", stop);
  process.on("SIGINT", stop);

  await runWorker(stopping.signal);
  await prisma.$disconnect();
}

start().then(
  () => process.exit(0),
  (err) => {
    console.error("[worker] can't start:", toLoggableError(err));
    process.exit(1);
  },
);
