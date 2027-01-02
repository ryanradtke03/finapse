import { findProblems } from "./findProblems";
import type { AnswerKey, Grade, Scan } from "./types";

export function gradeReceipt(scan: Scan, key: AnswerKey): Grade {
  // There's no answer to grade, so this isn't the AI reading it wrong.
  if (scan.outcome === "failed") return "failed to scan";
  return findProblems(scan, key).length === 0 ? "pass" : "fail";
}
