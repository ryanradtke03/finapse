// Scores one run of scans, prints the report and saves it. It never calls the AI, so it's free.
// RECEIPTS_DIR=<folder> npm run score -w packages/receipt-scanner -- <run name>
import { readRun } from "./readRun";
import { receiptsDir } from "./receiptsDir";
import { buildReport } from "./report";
import { saveScore } from "./saveScore";

function main() {
  const run = process.argv[2];
  if (!run) throw new Error("Say which run to score, such as: score v1");
  const dir = receiptsDir();
  const entries = readRun(dir, run);
  const report = buildReport(entries);
  console.log(report.text);

  const path = saveScore(dir, run, entries, report);
  console.log(
    `\n${path ? `Saved to ${path}` : "Same as the last saved score"}`,
  );
}

try {
  main();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
