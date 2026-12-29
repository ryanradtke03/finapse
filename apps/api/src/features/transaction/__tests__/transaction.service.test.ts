import { describe, it, expect } from "vitest";
import {
  buildMerchantBackfillWhere,
  deriveMerchantKey,
  summarize,
} from "../transaction.service";

describe("deriveMerchantKey", () => {
  it("prefers the Plaid merchant entity id", () => {
    expect(
      deriveMerchantKey({
        merchantEntityId: "abc123",
        merchantName: "Joe's",
        name: "JOES COFFEE",
      }),
    ).toBe("entity:abc123");
  });

  it("falls back to a normalized (lowercased, trimmed) merchant name", () => {
    expect(
      deriveMerchantKey({
        merchantEntityId: null,
        merchantName: "  Joe's Coffee  ",
        name: "SQ *JOES 123",
      }),
    ).toBe("name:joe's coffee");
  });

  it("falls back to the raw name when there's no merchant name (sandbox rows)", () => {
    expect(
      deriveMerchantKey({
        merchantEntityId: null,
        merchantName: null,
        name: "8OZ POKE",
      }),
    ).toBe("name:8oz poke");
  });

  it("returns null when there's nothing to key on", () => {
    expect(
      deriveMerchantKey({
        merchantEntityId: null,
        merchantName: null,
        name: null,
      }),
    ).toBeNull();
    expect(
      deriveMerchantKey({
        merchantEntityId: null,
        merchantName: "   ",
        name: "   ",
      }),
    ).toBeNull();
  });
});

describe("buildMerchantBackfillWhere", () => {
  it("keeps BOTH the merchant filter and the source guard (regression: dup OR)", () => {
    const where = buildMerchantBackfillWhere("u1", "name:8oz poke", "origin-id");

    // Must exclude the origin row.
    expect(where.id).toEqual({ not: "origin-id" });

    // The merchant match and the "only untouched rows" guard must both survive,
    // combined under AND — not collapsed into a single OR that matches all rows.
    const and = where.AND as Array<Record<string, unknown>>;
    expect(Array.isArray(and)).toBe(true);
    expect(and).toHaveLength(2);

    const merchantClause = and[0];
    expect(merchantClause.merchantEntityId).toBeNull();
    expect(merchantClause.OR).toEqual([
      { merchantName: { equals: "8oz poke", mode: "insensitive" } },
      { merchantName: null, name: { equals: "8oz poke", mode: "insensitive" } },
    ]);

    const sourceGuard = and[1];
    expect(sourceGuard.OR).toEqual([
      { categorySource: null },
      { categorySource: "MERCHANT_RULE" },
    ]);
  });

  it("matches by entity id when the key is entity-scoped", () => {
    const where = buildMerchantBackfillWhere("u1", "entity:abc123", "origin-id");
    const and = where.AND as Array<Record<string, unknown>>;
    expect(and[0]).toEqual({ merchantEntityId: "abc123" });
  });
});

describe("summarize", () => {
  const rows = [
    { date: new Date("2026-12-01"), amount: 1750, category: "HOUSING_RENT" },
    { date: new Date("2026-12-01"), amount: -2150, category: "INCOME" },
    { date: new Date("2026-12-02"), amount: 500, category: "TRANSFERS" },
    { date: new Date("2026-12-02"), amount: -500, category: "TRANSFERS" },
    { date: new Date("2026-12-03"), amount: 6, category: "DINING" },
    { date: new Date("2026-12-04"), amount: 30, category: "DINING" },
  ];

  it("leaves transfers out of every total", () => {
    expect(summarize(rows, { includeTransfers: false })).toEqual({
      byCategory: [
        { category: "HOUSING_RENT", total: 1750, count: 1 },
        { category: "DINING", total: 36, count: 2 },
      ],
      byDay: [
        { date: "2026-12-01", spending: 1750, income: 2150 },
        { date: "2026-12-03", spending: 6, income: 0 },
        { date: "2026-12-04", spending: 30, income: 0 },
      ],
      totalSpent: 1786,
      totalIncome: 2150,
    });
  });

  it("counts transfers when they are asked for", () => {
    const summary = summarize(rows, { includeTransfers: true });
    expect(summary.totalSpent).toBe(2286);
    expect(summary.totalIncome).toBe(2650);
  });
});
