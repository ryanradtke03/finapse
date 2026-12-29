import { describe, expect, it } from "vitest";
import { getChange, getTrend } from "../spending";

const upGood = { direction: "up", isGood: true };
const upBad = { direction: "up", isGood: false };
const downGood = { direction: "down", isGood: true };
const downBad = { direction: "down", isGood: false };

describe("getTrend", () => {
  it("treats more spending as bad and less as good", () => {
    expect(getTrend(120, 100, "lower")).toEqual({
      text: "20% more than before",
      change: upBad,
    });
    expect(getTrend(80, 100, "lower")).toEqual({
      text: "20% less than before",
      change: downGood,
    });
  });

  it("treats more income or money kept as good and less as bad", () => {
    expect(getTrend(120, 100, "higher").change).toEqual(upGood);
    expect(getTrend(80, 100, "higher").change).toEqual(downBad);
  });

  it("follows money kept across and below zero", () => {
    expect(getTrend(-200, 100, "higher")).toEqual({
      text: "$100 before",
      change: downBad,
    });
    expect(getTrend(100, -200, "higher")).toEqual({
      text: "-$200 before",
      change: upGood,
    });
    expect(getTrend(-200, -500, "higher").change).toEqual(upGood);
    expect(getTrend(-500, -200, "higher").change).toEqual(downBad);
  });

  it("has no change when it reads as the same", () => {
    expect(getTrend(100.2, 99.9, "lower")).toEqual({ text: "Same as before" });
    // A dollar apart, but 0% once rounded.
    expect(getTrend(10_001, 10_000, "lower")).toEqual({
      text: "Same as before",
    });
  });
});

describe("getChange", () => {
  it("compares with nothing spent before", () => {
    expect(getChange(40, 0, "lower")).toEqual(upBad);
    expect(getChange(0, 0, "lower")).toBeUndefined();
  });
});
