import { findProblems } from "./findProblems";
import { gradeReceipt } from "./gradeReceipt";
import { countItems, showScores, type Counts } from "./scoreItems";
import type { AnswerKey, Scan } from "./types";

export type Entry = {
  name: string; // the file name, such as "04-target"
  key: AnswerKey & { checked: boolean };
  // null when this run has no scan of it. Saved scans also say what they cost.
  scan: (Scan & { model?: string; costUsd?: number }) | null;
};

export type Report = {
  text: string;
  passed: number;
  graded: number; // failed calls aren't graded
  failedToScan: number;
  counts: Counts; // every receipt added up
};

// Crashed calls and photos without a total have no items to score.
function countsFor(scan: Scan, key: AnswerKey): Counts | null {
  if (scan.outcome === "failed" || "expected" in key) return null;
  const aiItems = scan.outcome === "scanned" ? scan.receipt.items : [];
  return countItems(aiItems, key.items);
}

function scoreLine(counts: Counts): string {
  const { recall, precision, pricesRight } = showScores(counts);
  return `recall ${recall}, precision ${precision}, prices right ${pricesRight}`;
}

function receiptLines(name: string, scan: Scan, key: AnswerKey): string[] {
  const grade = gradeReceipt(scan, key);
  if (grade === "pass") return [`pass  ${name}`];
  if (scan.outcome === "failed") {
    return [`FAILED TO SCAN  ${name}`, `      ${scan.error}`];
  }
  const counts = countsFor(scan, key);
  const details = findProblems(scan, key);
  if (counts) details.push(scoreLine(counts));
  return [`FAIL  ${name}`, ...details.map((line) => `      ${line}`)];
}

export function buildReport(entries: Entry[]): Report {
  const lines: string[] = [];
  const total: Counts = { found: 0, inKey: 0, listed: 0, pricesRight: 0 };
  let passed = 0;
  let graded = 0;
  let failedToScan = 0;

  for (const { name, key, scan } of entries) {
    if (!scan) continue;
    lines.push(...receiptLines(name, scan, key));

    const grade = gradeReceipt(scan, key);
    if (grade === "failed to scan") failedToScan++;
    else graded++;
    if (grade === "pass") passed++;

    const counts = countsFor(scan, key);
    if (!counts) continue;
    total.found += counts.found;
    total.inKey += counts.inKey;
    total.listed += counts.listed;
    total.pricesRight += counts.pricesRight;
  }

  lines.push(
    "",
    `Passed: ${passed} of ${graded}`,
    `Failed to scan: ${failedToScan}`,
    `Items: ${scoreLine(total)}`,
  );

  const names = (list: Entry[]) => list.map(({ name }) => name).join(", ");
  const notScanned = entries.filter(({ scan }) => !scan);
  const unchecked = entries.filter(({ key }) => !key.checked);
  if (notScanned.length > 0) {
    lines.push("", `Warning: this run has no scan of ${names(notScanned)}`);
  }
  if (unchecked.length > 0) {
    lines.push(
      "",
      `Warning: nobody has checked the key of ${names(unchecked)}`,
    );
  }
  return {
    text: lines.join("\n"),
    passed,
    graded,
    failedToScan,
    counts: total,
  };
}
