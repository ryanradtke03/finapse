import { expect, test } from "vitest";
import type { Receipt } from "./receipt";
import { decideOutcome, needsReview } from "./decideOutcome";

const item = (name: string, price: string | null) => ({
  printed: name.toUpperCase(),
  name,
  quantity: null,
  price,
});

// A made-up receipt that adds up: 10.06 + 4.29 = 14.35, and 0.57 tax is 14.92
const good: Receipt = {
  merchant: "Joe's",
  date: "2027-01-01",
  items: [item("coffee", "10.06"), item("eggs", "4.29")],
  details: [],
  subtotal: "14.35",
  discountsAfterSubtotal: [],
  tax: "0.57",
  tip: null,
  total: "14.92",
};
const review = (changes: Partial<Receipt>) =>
  needsReview({ ...good, ...changes });

test("a receipt that adds up needs no review", () =>
  expect(review({})).toBe(false));

test("R1: items that don't add up to the subtotal need review", () =>
  expect(
    review({ items: [item("coffee", "9.06"), item("eggs", "4.29")] }),
  ).toBe(true));

test("R5: a receipt with an unreadable part is returned, marked for review", () => {
  const items = [item("coffee", "10.06"), item("eggs", null)];
  const receipt = { ...good, items };
  expect(decideOutcome(receipt)).toEqual({
    outcome: "scanned",
    receipt,
    needsReview: true,
  });
  expect(review({ items: [item("coffee", "10.06")] })).toBe(true);
  expect(review({ merchant: null })).toBe(true);
  expect(review({ date: null })).toBe(true);
});

test("R8: a photo with no total is rejected", () => {
  const rejected = {
    outcome: "rejected",
    reason: "No total could be read, so a new photo is needed",
  };
  expect(decideOutcome({ ...good, total: null })).toEqual(rejected);
  expect(decideOutcome({ ...good, total: "unclear" })).toEqual(rejected);
});

test("details are never added up", () =>
  expect(
    review({
      details: [
        { printed: "NO: CHEESE", price: "0.00" },
        { printed: "STEAK", price: "-14.99" },
      ],
    }),
  ).toBe(false));

test("R16: a discount after the subtotal is taken off the total", () => {
  const target = {
    items: [item("soap", "17.40")],
    subtotal: "17.40",
    tax: "1.49",
    total: "18.02",
  };
  expect(review({ ...target, discountsAfterSubtotal: ["0.87"] })).toBe(false);
  expect(review({ ...target, discountsAfterSubtotal: [] })).toBe(true);
});

test("R17: with no subtotal, the items, tax and tip must reach the total", () => {
  const small = { subtotal: null, tax: null, tip: "0.10", total: "1.48" };
  expect(review({ ...small, items: [item("bread", "1.38")] })).toBe(false);
  expect(review({ ...small, items: [item("bread", "1.28")] })).toBe(true);
});

test("an unreadable price needs review, even if the rest adds up", () => {
  const items = [...good.items, item("bread", null)];
  expect(review({ items })).toBe(true);
});

test("a misread subtotal needs review, even if the total is right", () =>
  expect(review({ subtotal: "14.53" })).toBe(true));

test("a total that doesn't fit the subtotal and tax needs review", () =>
  expect(review({ total: "149.20" })).toBe(true));
