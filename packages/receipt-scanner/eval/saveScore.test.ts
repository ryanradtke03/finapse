import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, test } from "vitest";
import { buildReport, type Entry } from "./report";
import { saveScore } from "./saveScore";

let dir: string;
beforeEach(() => void (dir = mkdtempSync(join(tmpdir(), "receipts-"))));
afterEach(() => rmSync(dir, { recursive: true }));

// A made-up receipt with only milk on it
const milk = (name: string): Entry => ({
  name: "joes",
  key: {
    checked: true,
    merchantNames: ["Joe's"],
    date: null,
    items: [{ names: ["milk"], mustHave: ["milk"], price: "3.49" }],
    total: "3.49",
  },
  scan: {
    outcome: "scanned",
    model: "claude-haiku-5-5",
    costUsd: 0.0009,
    receipt: {
      merchant: "Joe's",
      date: null,
      items: [{ name, price: "3.49" }],
      total: "3.49",
    },
  },
});
const score = (run: string, entry: Entry, minute: number) =>
  saveScore(
    dir,
    run,
    [entry],
    buildReport([entry]),
    new Date(2027, 0, 31, 17, minute),
  );
const table = () =>
  readFileSync(join(dir, "scores/scores.csv"), "utf8").trim().split("\n");

test("saves the full report and a line in the table", () => {
  const path = score("v1", milk("milk"), 5);
  expect(path).toBe(join(dir, "scores/2027-01-31 17-05-00 v1.txt"));
  expect(readFileSync(path!, "utf8")).toBe(buildReport([milk("milk")]).text);
  expect(table()).toEqual([
    "scored at,run,model,receipts passed,failed to scan,recall,precision,prices right,cost in dollars",
    "2027-01-31 17:05:00,v1,claude-haiku-5-5,1 of 1,0,1 of 1,1 of 1,1 of 1,0.0009",
  ]);
});

test("a changed score is added, and the old one stays", () => {
  score("v1", milk("butter"), 5);
  score("v1", milk("milk"), 6);
  expect(table()).toHaveLength(3);
  expect(readdirSync(join(dir, "scores"))).toHaveLength(3);
});

test("scoring again with the same result saves nothing new", () => {
  score("v1", milk("milk"), 5);
  expect(score("v1", milk("milk"), 6)).toBeNull();
  expect(table()).toHaveLength(2);
});

test("the same result from another run is still saved", () => {
  score("v1", milk("milk"), 5);
  score("v2", milk("milk"), 6);
  expect(table()).toHaveLength(3);
});
