import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import type { Entry, Report } from "./report";
import { showScores } from "./scoreItems";

const COLUMNS =
  "scored at,run,model,receipts passed,failed to scan,recall,precision,prices right,cost in dollars";

// Saves the report and adds a line to scores.csv. Returns the report's path, or
// null when this run's last saved report says exactly the same.
export function saveScore(
  receiptsDir: string,
  run: string,
  entries: Entry[],
  report: Report,
  now = new Date(),
): string | null {
  const dir = join(receiptsDir, "scores");
  mkdirSync(dir, { recursive: true });

  // File names start with the date, so the last one in order is the newest.
  const last = readdirSync(dir)
    .filter((file) => file.endsWith(` ${run}.txt`))
    .sort()
    .at(-1);
  if (last && readFileSync(join(dir, last), "utf8") === report.text) {
    return null;
  }

  const scans = entries.flatMap(({ scan }) => scan ?? []);
  const models = new Set(scans.flatMap(({ model }) => model ?? []));
  const cost = scans.reduce((sum, { costUsd }) => sum + (costUsd ?? 0), 0);
  const { recall, precision, pricesRight } = showScores(report.counts);
  // Swedish dates look like 2027-01-31 17:05:00, in your own time zone.
  const time = now.toLocaleString("sv-SE");
  const line = [
    time,
    run,
    [...models].join(" + "),
    `${report.passed} of ${report.graded}`,
    report.failedToScan,
    recall,
    precision,
    pricesRight,
    cost.toFixed(4),
  ].join(",");

  const table = join(dir, "scores.csv");
  if (!existsSync(table)) writeFileSync(table, `${COLUMNS}\n`);
  appendFileSync(table, `${line}\n`);

  const path = join(dir, `${time.replace(/:/g, "-")} ${run}.txt`);
  writeFileSync(path, report.text);
  return path;
}
