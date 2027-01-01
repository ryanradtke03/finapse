import { expect, test } from "vitest";
import { nameMatches } from "./nameMatches";

const milk = (ai: string) => nameMatches(ai, ["whole milk"], ["milk"]);
const orange = (ai: string) =>
  nameMatches(ai, ["large navel orange"], ["orange"]);
const stacker = (ai: string) =>
  nameMatches(
    ai,
    ["turkey stacker", "turkey sandwich"],
    ["stacker", "sandwich"],
  );

test("the same name is right", () => expect(milk("Whole Milk")).toBe(true));
test("less detail is right", () => expect(milk("milk")).toBe(true));
test("a different product is wrong", () =>
  expect(milk("almond milk")).toBe(false));
test("a detail on its own is wrong", () => expect(orange("Large")).toBe(false));
test("an empty name is wrong", () => expect(milk("")).toBe(false));
test("either must-have word is enough", () => {
  expect(stacker("Turkey Stacker")).toBe(true);
  expect(stacker("turkey sandwich")).toBe(true);
});
test("one battery matches batteries", () =>
  expect(
    nameMatches("AAA battery", ["24 pack AAA batteries"], ["batteries"]),
  ).toBe(true));
test("one cookie matches cookies", () =>
  expect(nameMatches("cookie", ["cookies"], ["cookies"])).toBe(true));
test("accents don't matter", () =>
  expect(
    nameMatches("Tortilla Española", ["Tortilla Espanola"], ["tortilla"]),
  ).toBe(true));
test("must-have words get the same clean-up", () =>
  expect(nameMatches("jalapeno", ["Jalapeños"], ["Jalapeño"])).toBe(true));
