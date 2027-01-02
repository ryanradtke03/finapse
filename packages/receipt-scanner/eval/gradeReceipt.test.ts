import { expect, test } from "vitest";
import { gradeReceipt } from "./gradeReceipt";
import type { AnswerKey, ScannedReceipt } from "./types";

// A made-up receipt: milk 3.49 and eggs 4.29, total 7.78
const key: AnswerKey = {
  merchantNames: ["Joe's Café", "Joe's"],
  date: "2027-01-01",
  items: [
    { names: ["whole milk"], mustHave: ["milk"], price: "3.49" },
    { names: ["eggs"], mustHave: ["eggs"], price: "4.29" },
  ],
  total: "7.78",
};
const milk = { name: "whole milk", price: "3.49" };
const eggs = { name: "eggs", price: "4.29" };
const noTotalKey: AnswerKey = { expected: "rejected: no total" };

// A perfect scan, except for the parts a test changes
const scanned = (changes: Partial<ScannedReceipt> = {}) => ({
  outcome: "scanned" as const,
  receipt: {
    merchant: "Joe's Café",
    date: "2027-01-01",
    items: [milk, eggs],
    total: "7.78",
    ...changes,
  },
});
const rejected = { outcome: "rejected" as const, reason: "no total" };
const crashed = { outcome: "failed" as const, error: "timeout" };
const grade = (changes: Partial<ScannedReceipt>) =>
  gradeReceipt(scanned(changes), key);

test("everything right passes", () => expect(grade({})).toBe("pass"));
test("S9: a wrong total fails, even with every item right", () =>
  expect(grade({ total: "77.80" })).toBe("fail"));
test("a wrong date fails", () =>
  expect(grade({ date: "2026-01-01" })).toBe("fail"));
test("a wrong merchant fails", () =>
  expect(grade({ merchant: "Jim's" })).toBe("fail"));
test("a missed item fails", () =>
  expect(grade({ items: [milk] })).toBe("fail"));
test("a made-up item fails", () =>
  expect(grade({ items: [milk, eggs, { ...eggs }] })).toBe("fail"));
test("a wrong item price fails", () =>
  expect(grade({ items: [milk, { ...eggs, price: "4.92" }] })).toBe("fail"));
test("parts the AI couldn't read fail", () => {
  expect(grade({ merchant: null })).toBe("fail");
  expect(grade({ date: null })).toBe("fail");
  expect(grade({ total: null })).toBe("fail");
});
test("punctuation, capitals and accents in the merchant don't matter", () =>
  expect(grade({ merchant: "JOES CAFE" })).toBe("pass"));

test("S10: a crashed call is failed to scan, whatever the key says", () => {
  expect(gradeReceipt(crashed, key)).toBe("failed to scan");
  expect(gradeReceipt(crashed, noTotalKey)).toBe("failed to scan");
});
test("S12: a photo with no total passes only when it's rejected", () => {
  expect(gradeReceipt(rejected, noTotalKey)).toBe("pass");
  expect(gradeReceipt(scanned(), noTotalKey)).toBe("fail");
});
test("rejecting a readable receipt fails", () =>
  expect(gradeReceipt(rejected, key)).toBe("fail"));
