import "./config/env";
import { prisma } from "./db/prisma";
import { getQueueSummary } from "./features/plaid/plaid.jobs";
import { toLoggableError } from "./lib/errors";

// Prints the state of the bank sync queue. Run it with `npm run jobs`.
async function main() {
  const { counts, failed } = await getQueueSummary();

  console.log("\nBank sync jobs");
  for (const [status, count] of Object.entries(counts)) {
    console.log(`  ${status.toLowerCase().padEnd(8)} ${count}`);
  }

  if (failed.length > 0) {
    console.log("\nFailed");
    for (const { bank, failedAt, attempts, reason } of failed) {
      const tries = attempts === 1 ? "1 attempt" : `${attempts} attempts`;
      console.log(
        `  ${failedAt.toLocaleString()}  ${bank}, ${tries}: ${reason}`,
      );
    }
  }
}

main()
  .catch((err) => {
    console.error("Couldn't read the queue:", toLoggableError(err));
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
