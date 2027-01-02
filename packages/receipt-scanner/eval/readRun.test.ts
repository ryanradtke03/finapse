import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, test } from "vitest";
import { readRun } from "./readRun";

let dir: string;
const write = (path: string, data: unknown) =>
  writeFileSync(join(dir, path), JSON.stringify(data));
const milkKey = (price: string) => ({
  checked: true,
  merchantNames: ["Joe's"],
  date: null,
  items: [{ names: ["milk"], mustHave: ["milk"], price }],
  total: "3.49",
});
const crashed = { outcome: "failed", error: "timeout" };

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "receipts-"));
  mkdirSync(join(dir, "key"));
  mkdirSync(join(dir, "scans/v1"), { recursive: true });
});
afterEach(() => rmSync(dir, { recursive: true }));

test("puts each key next to its scan", () => {
  write("key/a.json", milkKey("3.49"));
  write("key/b.json", milkKey("3.49"));
  write("scans/v1/b.json", crashed);
  expect(readRun(dir, "v1")).toEqual([
    { name: "a", key: milkKey("3.49"), scan: null },
    { name: "b", key: milkKey("3.49"), scan: crashed },
  ]);
});
test("stops on a bad price in a key, even if the AI never found that item", () => {
  write("key/a.json", milkKey("3,49"));
  expect(() => readRun(dir, "v1")).toThrow('bad price: "3,49"');
});
test("stops on a scan without a key", () => {
  write("scans/v1/a.json", crashed);
  expect(() => readRun(dir, "v1")).toThrow("no answer key: a.json");
});
test("stops when the run doesn't exist", () =>
  expect(() => readRun(dir, "v2")).toThrow("There's no run"));
