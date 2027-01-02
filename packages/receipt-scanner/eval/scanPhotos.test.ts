import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "vitest";
import type { ScanResult } from "../src/scanReceipt";
import { costOf, mostPerScan } from "./cost";
import { hasAnswer, scanPhotos } from "./scanPhotos";

// Made-up results, so nothing is sent. This one costs 0.01 on Haiku.
const model = "claude-haiku-5-5";
const noTotal = { outcome: "rejected", reason: "No total" } as const;
const about = { model, promptVersion: "v1", rawAnswer: "{}" };
const costs1Cent: ScanResult = {
  ...about,
  ...noTotal,
  tokens: { input: 0, output: 20_000 },
};
const noAnswer: ScanResult = {
  ...about,
  rawAnswer: null,
  tokens: null,
  outcome: "failed",
  error: "busy",
};

async function run(maxUsd: number, result: ScanResult, mostPerScan = 0.02) {
  const events: string[] = [];
  const summary = await scanPhotos(["a", "b", "c"], {
    maxUsd,
    mostPerScan,
    scan: async (name) => (events.push(`scan ${name}`), result),
    save: (name, file) => events.push(`save ${name} ${file.costUsd}`),
  });
  return { events, ...summary };
}

test("saves each scan before the next one starts", async () => {
  const { events, notScanned } = await run(1, costs1Cent);
  expect(events).toEqual([
    "scan a",
    "save a 0.01",
    "scan b",
    "save b 0.01",
    "scan c",
    "save c 0.01",
  ]);
  expect(notScanned).toEqual([]);
});

// After a and b, 0.02 is spent. The next one could cost 0.02, which makes 0.04.
test("stops before a scan that could pass the limit", async () => {
  const { spent, notScanned } = await run(0.035, costs1Cent);
  expect(spent).toBeCloseTo(0.02);
  expect(notScanned).toEqual(["c"]);
});

test("scans nothing when even one scan could pass the limit", async () =>
  expect((await run(0.01, costs1Cent)).events).toEqual([]));

test("a call with no answer counts as the most it could cost", async () => {
  const { spent, notScanned } = await run(0.05, noAnswer);
  expect(spent).toBeCloseTo(0.04);
  expect(notScanned).toEqual(["c"]);
});

test("cost: 2,000 tokens in and 1,000 out on Haiku is 0.0007", () =>
  expect(costOf(model, { input: 2000, output: 1000 })).toBeCloseTo(0.0007, 8));

test("a model with no price can't be used", () =>
  expect(() => costOf("made-up", { input: 1, output: 1 })).toThrow("made-up"));

test("a longer prompt raises the most a scan can cost", () =>
  expect(mostPerScan(model, "long prompt")).toBeGreaterThan(
    mostPerScan(model, ""),
  ));

test("only a scan that got an answer is kept from being scanned again", () => {
  const dir = mkdtempSync(join(tmpdir(), "scans-"));
  const save = (name: string, result: ScanResult) => {
    const path = join(dir, name);
    writeFileSync(path, JSON.stringify(result));
    return path;
  };
  expect(hasAnswer(save("paid.json", costs1Cent))).toBe(true);
  expect(hasAnswer(save("busy.json", noAnswer))).toBe(false);
  expect(hasAnswer(join(dir, "missing.json"))).toBe(false);
});
