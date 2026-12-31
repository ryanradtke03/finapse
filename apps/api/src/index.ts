import "dotenv/config";
import { createApp } from "./app";
import { envInt } from "./config/env";
import { prisma } from "./db/prisma";
import { prepareWorker, runWorker } from "./features/plaid/plaid.workerLoop";

const app = createApp();
const port = envInt("PORT", 3001);

async function start() {
  const dbUrl = process.env.DATABASE_URL ?? process.env.DATABASE_URL; // optional fallback
  if (!dbUrl) {
    console.error("Missing DATABASE_URL");
    process.exit(1);
  }

  // Off unless set, because bank syncs normally run in their own process
  // (worker.ts). The Render demo has no worker, so its API runs them.
  const runsWorker = process.env.RUN_WORKER_IN_API === "true";
  if (runsWorker) prepareWorker();

  try {
    await prisma.$connect();
    console.log("✅ DB connected");
  } catch (err) {
    console.error("❌ DB connection failed:", err);
    process.exit(1);
  }

  const server = app.listen(port, () => {
    console.log(`API listening on http://localhost:${port}`);
  });

  const stopping = new AbortController();
  const worker = runsWorker ? runWorker(stopping.signal) : undefined;

  const shutdown = async (signal: string) => {
    console.log(`\n${signal} received, shutting down...`);
    stopping.abort();
    server.close(async () => {
      try {
        // Let the current sync finish before its database connection closes.
        await worker;
        await prisma.$disconnect();
      } finally {
        process.exit(0);
      }
    });
  };

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

start();
