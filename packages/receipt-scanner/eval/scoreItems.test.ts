import { expect, test } from "vitest";
import { countItems, showScores } from "./scoreItems";

// Made-up items, all at 1.00 unless a test says otherwise
const key = (word: string, price = "1.00") => ({
  names: [word],
  mustHave: [word],
  price,
});
const ai = (name: string, price = "1.00") => ({ name, price });

const scores = (...args: Parameters<typeof countItems>) =>
  showScores(countItems(...args));

test("one margarita listed five times has low precision", () =>
  expect(
    scores(
      Array.from({ length: 5 }, () => ai("margarita")),
      [key("margarita")],
    ),
  ).toEqual({ recall: "1 of 1", precision: "1 of 5", pricesRight: "1 of 1" }));
test("an empty list has zero recall and no precision", () =>
  expect(scores([], [key("milk"), key("eggs")])).toEqual({
    recall: "0 of 2",
    precision: "n/a",
    pricesRight: "n/a",
  }));
test("a wrong price only lowers prices right", () =>
  expect(
    scores(
      [ai("milk", "3.48"), ai("eggs")],
      [key("milk", "3.49"), key("eggs")],
    ),
  ).toEqual({ recall: "2 of 2", precision: "2 of 2", pricesRight: "1 of 2" }));
