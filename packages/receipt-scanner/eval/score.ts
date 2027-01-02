// Scores one run of scans and prints the report. It never calls the AI, so it's free.
// RECEIPTS_DIR=<folder> npm run score -w packages/receipt-scanner -- <run name>
import { readRun } from "./readRun";
import { receiptsDir } from "./receiptsDir";
import { buildReport } from "./report";

function main() {
  const run = process.argv[2];
  if (!run) throw new Error("Say which run to score, such as: score v1");
  console.log(buildReport(readRun(receiptsDir(), run)));
}

try {
  main();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
