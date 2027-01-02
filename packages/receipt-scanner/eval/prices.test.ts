import { expect, test } from "vitest";
import { nameMatches } from "./nameMatches";
import { toCents } from "../src/toCents";
import { priceMatches } from "./prices";

test("reads dollar signs, commas and minus signs", () => {
  expect(toCents("3.49")).toBe(349);
  expect(toCents("$1,204.50")).toBe(120450);
  expect(toCents("-1.00")).toBe(-100);
});
test("cents are exact, not decimals", () => expect(toCents("4.35")).toBe(435));
test("bad text is never turned into a number", () => {
  for (const bad of ["unclear", "", "3.4", "3.499", "3.49 or 3.99", "1,2.50"]) {
    expect(toCents(bad)).toBe(null);
  }
});
test("S3: the name is right and the price is wrong", () => {
  expect(nameMatches("Whole milk", ["whole milk"], ["milk"])).toBe(true);
  expect(priceMatches("3.48", "3.49")).toBe(false);
});
test("the same price is right, however it's written", () =>
  expect(priceMatches("$3.49", "3.49")).toBe(true));
test("an unreadable AI price is wrong", () => {
  expect(priceMatches("unclear", "3.49")).toBe(false);
  expect(priceMatches(null, "3.49")).toBe(false);
});
test("a bad price in the key is an error", () =>
  expect(() => priceMatches("3.49", "3.4q")).toThrow("3.4q"));
