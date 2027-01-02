import { existsSync, readFileSync } from "node:fs";
import type { ScanResult } from "../src/scanReceipt";
import { costOf } from "./cost";

export type ScanFile = ScanResult & { seconds: number; costUsd: number };

type Options = {
  maxUsd: number;
  mostPerScan: number;
  scan: (name: string) => Promise<ScanResult>;
  save: (name: string, file: ScanFile) => void;
};

// Scans photos one at a time, and stops before a scan that could pass the limit.
export async function scanPhotos(
  names: string[],
  { maxUsd, mostPerScan, scan, save }: Options,
): Promise<{ spent: number; notScanned: string[] }> {
  let spent = 0;
  for (const [i, name] of names.entries()) {
    if (spent + mostPerScan > maxUsd) {
      return { spent, notScanned: names.slice(i) };
    }
    const start = performance.now();
    const result = await scan(name);
    const seconds = (performance.now() - start) / 1000;

    // With no answer we can't see the cost, so count the most it could be.
    const costUsd = result.tokens
      ? costOf(result.model, result.tokens)
      : mostPerScan;
    spent += costUsd;
    save(name, { ...result, seconds, costUsd });
  }
  return { spent, notScanned: [] };
}

// True when this file holds an answer from the AI, which you paid for. A call
// that never got an answer, such as one with a wrong key, can be tried again.
export function hasAnswer(path: string): boolean {
  if (!existsSync(path)) return false;
  const file: ScanFile = JSON.parse(readFileSync(path, "utf8"));
  return file.tokens !== null;
}
