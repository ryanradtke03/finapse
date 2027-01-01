import { expect, test } from "vitest";
import { pairItems } from "./pairItems";

// A made-up item whose name is one word, e.g. "milk"
const key = (word: string, price: string) => ({
  names: [word],
  mustHave: [word],
  price,
});
const ai = (name: string, price: string | null) => ({ name, price });

// Each pair as "AI price -> key price", in any order
const pricePairs = (...args: Parameters<typeof pairItems>) =>
  pairItems(...args)
    .map((pair) => `${pair.ai.price} -> ${pair.key.price}`)
    .sort();

test("two milks pair by price, in either order", () => {
  const keys = [key("milk", "3.49"), key("milk", "1.99")];
  const right = ["1.99 -> 1.99", "3.49 -> 3.49"];
  expect(pricePairs([ai("milk", "1.99"), ai("milk", "3.49")], keys)).toEqual(
    right,
  );
  expect(pricePairs([ai("milk", "3.49"), ai("milk", "1.99")], keys)).toEqual(
    right,
  );
});
test("a misread milk gets the one that's left", () =>
  expect(
    pricePairs(
      [ai("milk", "3.48"), ai("milk", "1.99")],
      [key("milk", "1.99"), key("milk", "3.49")],
    ),
  ).toEqual(["1.99 -> 1.99", "3.48 -> 3.49"]));
test("S11: one margarita listed twice pairs once", () =>
  expect(
    pricePairs(
      [ai("margarita", "12.00"), ai("margarita", "12.00")],
      [key("margarita", "12.00")],
    ),
  ).toEqual(["12.00 -> 12.00"]));
test("S11: two real margaritas both pair", () =>
  expect(
    pricePairs(
      [ai("margarita", "12.00"), ai("margarita", "12.00")],
      [key("margarita", "12.00"), key("margarita", "12.00")],
    ),
  ).toEqual(["12.00 -> 12.00", "12.00 -> 12.00"]));
test("a different product doesn't pair, even at the same price", () =>
  expect(pricePairs([ai("butter", "3.49")], [key("milk", "3.49")])).toEqual(
    [],
  ));
