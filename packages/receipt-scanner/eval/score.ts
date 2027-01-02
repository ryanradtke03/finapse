// Scores one run of scans and prints the report. It never calls the AI, so it's free.
// RECEIPTS_DIR=<folder> npm run score -w packages/receipt-scanner -- <run name>
import { relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { readRun } from "./readRun";
import { buildReport } from "./report";

function main() {
  const run = process.argv[2];
  if (!run) throw new Error("Say which run to score, such as: score v1");

  const dir = process.env.RECEIPTS_DIR;
  if (!dir) throw new Error("Set RECEIPTS_DIR to your receipts folder");

  // The repo is public, so receipts must never be inside it.
  const repo = fileURLToPath(new URL("../../..", import.meta.url));
  if (!relative(repo, resolve(dir)).startsWith("..")) {
    throw new Error("RECEIPTS_DIR is inside the repo. Move your receipts out");
  }

  console.log(buildReport(readRun(dir, run)));
}

try {
  main();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
