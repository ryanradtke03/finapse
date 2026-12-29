import { describe, expect, it } from "vitest";
import { findTrends, getTrendMonths, type TrendRow } from "../trends";

function spend(
  date: string,
  amount: number,
  category = "DINING",
  accountId = "checking",
): TrendRow {
  return {
    accountId,
    date: new Date(date),
    amount,
    category,
    accountType: "depository",
  };
}

/** The same purchase on the 5th of each month from June to November 2026. */
function monthly(amounts: number[], category = "DINING"): TrendRow[] {
  return amounts.map((amount, i) =>
    spend(`2026-${String(6 + i).padStart(2, "0")}-05`, amount, category),
  );
}

function trendsOn(
  today: string,
  rows: TrendRow[],
  historyStarts: Record<string, string> = { checking: "2025-01-01" },
) {
  return findTrends({
    months: getTrendMonths(today),
    rows,
    historyStarts: new Map(Object.entries(historyStarts)),
  });
}

describe("getTrendMonths", () => {
  it("compares up to the same day of the six months before", () => {
    const months = getTrendMonths("2026-12-18");
    expect(months.isFullMonth).toBe(false);
    expect(months.current).toEqual({
      startDate: "2026-12-01",
      endDate: "2026-12-18",
    });
    expect(months.previous).toHaveLength(6);
    expect(months.previous[0]).toEqual({
      startDate: "2026-06-01",
      endDate: "2026-06-18",
    });
  });

  it("stops at the last day of shorter months", () => {
    const ends = getTrendMonths("2027-03-31").previous.map((m) => m.endDate);
    expect(ends).toEqual([
      "2026-09-30",
      "2026-10-31",
      "2026-11-30",
      "2026-12-31",
      "2027-01-31",
      "2027-02-28",
    ]);
  });

  it("looks back at the whole month before for the first 7 days", () => {
    const months = getTrendMonths("2027-01-07");
    expect(months.isFullMonth).toBe(true);
    expect(months.current).toEqual({
      startDate: "2026-12-01",
      endDate: "2026-12-31",
    });
    expect(months.previous.at(-1)).toEqual({
      startDate: "2026-11-01",
      endDate: "2026-11-30",
    });
    expect(getTrendMonths("2027-01-08").isFullMonth).toBe(false);
  });
});

describe("findTrends", () => {
  it("uses the median, so one odd month doesn't move the usual", () => {
    const rows = [
      ...monthly([190, 190, 2000, 180, 200, 190]),
      spend("2026-12-10", 310),
    ];
    expect(trendsOn("2026-12-18", rows).changes).toEqual([
      { category: "DINING", current: 310, usual: 190 },
    ]);
  });

  it("takes the middle of the two middle months when there's an even number", () => {
    const rows = [
      ...monthly([10, 10, 100, 120, 500, 500]),
      spend("2026-12-10", 300),
    ];
    expect(trendsOn("2026-12-18", rows).changes[0].usual).toBe(110);
  });

  it("leaves out what earlier months spent after the same day", () => {
    const rows = [
      ...monthly([100, 100, 100, 100, 100, 100]),
      ...["06", "07", "08", "09", "10", "11"].map((month) =>
        spend(`2026-${month}-19`, 500),
      ),
      spend("2026-12-18", 200),
    ];
    expect(trendsOn("2026-12-18", rows).changes).toEqual([
      { category: "DINING", current: 200, usual: 100 },
    ]);
  });

  it("counts months without spending in a category as $0", () => {
    const rows = [
      ...monthly([10, 10, 10, 10, 10, 10], "GROCERIES"),
      spend("2026-09-05", 900, "TRAVEL"),
      spend("2026-12-10", 60, "TRAVEL"),
      spend("2026-12-10", 10, "GROCERIES"),
    ];
    expect(trendsOn("2026-12-18", rows).changes).toEqual([
      { category: "TRAVEL", current: 60, usual: 0 },
    ]);
  });

  it("rolls subcategories up and takes refunds off", () => {
    const rows = [
      ...monthly([50, 50, 50, 50, 50, 50], "TRANSPORTATION"),
      spend("2026-12-02", 100, "TRANSPORTATION_GAS"),
      spend("2026-12-03", 80, "TRANSPORTATION_TRANSIT"),
      spend("2026-12-04", -30, "TRANSPORTATION_TRANSIT"),
    ];
    expect(trendsOn("2026-12-18", rows).changes).toEqual([
      { category: "TRANSPORTATION", current: 150, usual: 50 },
    ]);
  });

  it.each([
    ["under $25", 50, 74, 0],
    ["exactly $25", 50, 75, 1],
    ["over $25 but under 20%", 1000, 1199, 0],
    ["exactly 20%", 1000, 1200, 1],
    ["down by enough", 100, 60, 1],
  ])("%s", (_name, usual, current, expected) => {
    const rows = [
      ...monthly(Array(6).fill(usual)),
      spend("2026-12-10", current),
    ];
    expect(trendsOn("2026-12-18", rows).changes).toHaveLength(expected);
  });

  it("lists the three biggest changes, up or down", () => {
    const flat = Array(6).fill(200);
    const rows = [
      ...monthly(flat, "DINING"),
      ...monthly(flat, "GROCERIES"),
      ...monthly(flat, "SHOPPING"),
      ...monthly(flat, "TRAVEL"),
      spend("2026-12-10", 260, "DINING"),
      spend("2026-12-10", 50, "GROCERIES"),
      spend("2026-12-10", 300, "SHOPPING"),
    ];
    expect(
      trendsOn("2026-12-18", rows).changes.map((change) => change.category),
    ).toEqual(["TRAVEL", "GROCERIES", "SHOPPING"]);
  });

  it("waits for the month to end before comparing bills", () => {
    const rows = [
      ...monthly([100, 100, 100, 100, 100, 100], "BILLS_POWER_AND_WATER"),
      spend("2026-12-05", 300, "BILLS_POWER_AND_WATER"),
    ];
    expect(trendsOn("2026-12-18", rows).changes).toEqual([]);
    expect(trendsOn("2027-01-03", rows).changes).toEqual([
      { category: "BILLS", current: 300, usual: 100 },
    ]);
  });

  it("ignores income and transfers", () => {
    const rows = [
      ...monthly([10, 10, 10, 10, 10, 10]),
      spend("2026-12-10", 10),
      spend("2026-12-10", -5000, "INCOME"),
      spend("2026-12-10", 5000, "TRANSFERS"),
    ];
    expect(trendsOn("2026-12-18", rows).changes).toEqual([]);
  });

  describe("history", () => {
    const rows = [
      ...monthly([900, 900, 900, 100, 100, 100]),
      spend("2026-12-10", 200, "DINING", "card"),
    ];

    it("only uses months that every spending account covers", () => {
      const trends = trendsOn("2026-12-18", rows, {
        checking: "2025-01-01",
        card: "2026-08-14",
      });
      expect(trends.changes).toEqual([
        { category: "DINING", current: 200, usual: 100 },
      ]);
    });

    it("says when comparisons start if there are too few", () => {
      const trends = trendsOn("2026-12-18", rows, {
        checking: "2025-01-01",
        card: "2026-09-02",
      });
      expect(trends).toMatchObject({
        hasEnoughHistory: false,
        startsOn: "2027-01-08",
        changes: [],
      });
      // And keeps that promise.
      const later = trendsOn("2027-01-08", rows, {
        checking: "2025-01-01",
        card: "2026-09-02",
      });
      expect(later.hasEnoughHistory).toBe(true);
    });

    it("ignores accounts that aren't used for spending", () => {
      const trends = trendsOn(
        "2026-12-18",
        [
          ...monthly([100, 100, 100, 100, 100, 100]),
          spend("2026-12-10", -5, "INCOME", "savings"),
        ],
        { checking: "2025-01-01", savings: "2026-12-01" },
      );
      expect(trends.hasEnoughHistory).toBe(true);
    });

    it("has no start date without any spending", () => {
      expect(trendsOn("2026-12-18", [])).toMatchObject({
        hasEnoughHistory: false,
        startsOn: null,
      });
    });
  });
});
