import { expect, test } from "vitest";
import { buildReport, type Entry } from "./report";
import type { ScannedReceipt } from "./types";

// A made-up receipt: milk 3.49, eggs 4.29 and bread 2.00, total 9.78
const item = (word: string, price: string) => ({
  names: [word],
  mustHave: [word],
  price,
});
const key = {
  checked: true,
  merchantNames: ["Joe's"],
  date: "2027-01-01",
  items: [item("milk", "3.49"), item("eggs", "4.29"), item("bread", "2.00")],
  total: "9.78",
};
const perfect: ScannedReceipt = {
  merchant: "Joe's",
  date: "2027-01-01",
  items: key.items.map(({ names, price }) => ({ name: names[0], price })),
  total: "9.78",
};
const entry = (name: string, changes: Partial<ScannedReceipt> = {}): Entry => ({
  name,
  key,
  scan: { outcome: "scanned", receipt: { ...perfect, ...changes } },
});
const crashed: Entry = {
  name: "crashed",
  key,
  scan: { outcome: "failed", error: "timeout" },
};
const report = (...entries: Entry[]) => buildReport(entries).text.split("\n");

test("a perfect scan gets every point", () =>
  expect(report(entry("joes"))).toEqual([
    "pass  joes",
    "",
    "Passed: 1 of 1",
    "Failed to scan: 0",
    "Items: recall 3 of 3, precision 3 of 3, prices right 3 of 3",
  ]));

test("a failed receipt says what went wrong before the scores", () => {
  const [milk, eggs] = perfect.items;
  const butter = { name: "butter", price: null };
  const items = [milk, { ...eggs, price: "4.92" }, butter];
  const broken = { merchant: "Jim's", date: null, total: "97.80", items };
  expect(report(entry("joes", broken)).slice(0, 8)).toEqual([
    "FAIL  joes",
    "      merchant: AI said Jim's, should be Joe's",
    "      date: AI said nothing, should be 2027-01-01",
    "      total: AI said 97.80, should be 9.78",
    "      missed: bread 2.00",
    "      made up: butter (no price)",
    "      price of eggs: AI said 4.92, should be 4.29",
    "      recall 2 of 3, precision 2 of 3, prices right 1 of 2",
  ]);
});

test("totals add up the counts of every receipt", () => {
  const lines = report(entry("a"), entry("b", { items: [] }));
  expect(lines).toContain("Passed: 1 of 2");
  expect(lines).toContain(
    "Items: recall 3 of 6, precision 3 of 3, prices right 3 of 3",
  );
});

test("a crashed call is shown but changes no score", () => {
  const lines = report(entry("a"), crashed);
  expect(lines).toContain("FAILED TO SCAN  crashed");
  expect(lines).toContain("      timeout");
  expect(lines).toContain("Passed: 1 of 1");
  expect(lines).toContain("Failed to scan: 1");
  expect(lines).toContain(
    "Items: recall 3 of 3, precision 3 of 3, prices right 3 of 3",
  );
});

test("rejecting a readable receipt misses all its items", () => {
  const scan = { outcome: "rejected" as const, reason: "no total" };
  const lines = report({ name: "joes", key, scan });
  expect(lines).toContain("      rejected a readable receipt: no total");
  expect(lines).toContain("Passed: 0 of 1");
  expect(lines).toContain(
    "Items: recall 0 of 3, precision n/a, prices right n/a",
  );
});

test("a photo with no total has no items to score", () => {
  const noTotal = { checked: true, expected: "rejected: no total" as const };
  const lines = report({ ...entry("blurry"), key: noTotal });
  expect(lines).toContain("      should have been rejected");
  expect(lines).toContain("Items: recall n/a, precision n/a, prices right n/a");
});

test("warns about unchecked keys and missing scans", () => {
  const lines = report(
    { ...entry("a"), key: { ...key, checked: false } },
    { name: "b", key, scan: null },
  );
  expect(lines).toContain("Warning: nobody has checked the key of a");
  expect(lines).toContain("Warning: this run has no scan of b");
  expect(lines).toContain("Passed: 1 of 1");
});
