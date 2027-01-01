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

// Scores two lists of names, e.g. "milk eggs", with every price right
const byName = (aiNames: string, keyNames: string) => {
  const { recall, precision } = scores(
    aiNames.split(" ").map((name) => ai(name)),
    keyNames.split(" ").map((name) => key(name)),
  );
  return { recall, precision };
};

test("S6: one missed and one made up lowers both", () =>
  expect(byName("milk bananas eggs butter", "milk bananas eggs bread")).toEqual(
    { recall: "3 of 4", precision: "3 of 4" },
  ));
test("S7: one missed only lowers recall", () =>
  expect(byName("milk bananas eggs", "milk bananas eggs bread")).toEqual({
    recall: "3 of 4",
    precision: "3 of 3",
  }));
test("S8: 6 listed, 4 of the 5 real items", () =>
  expect(
    byName(
      "milk bananas eggs bread butter soda",
      "milk bananas eggs bread rice",
    ),
  ).toEqual({ recall: "4 of 5", precision: "4 of 6" }));
