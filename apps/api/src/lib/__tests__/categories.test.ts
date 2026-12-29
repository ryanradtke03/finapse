import { describe, expect, it } from "vitest";
import {
  buildCategoryWhere,
  categorySchema,
  isWithin,
  resolveCategory,
} from "../categories";

function row(
  detail: string | null,
  primary: string | null = null,
  userCategory: string | null = null,
) {
  return {
    id: "t1",
    userCategory,
    personalFinanceCategoryDetail: detail,
    personalFinanceCategory: primary,
  };
}

describe("resolveCategory", () => {
  it("prefers the user's choice over the bank's", () => {
    const choice = row("FOOD_AND_DRINK_COFFEE", "FOOD_AND_DRINK", "GROCERIES");
    expect(resolveCategory(choice)).toBe("GROCERIES");
  });

  it.each([
    ["FOOD_AND_DRINK", "FOOD_AND_DRINK_GROCERIES", "GROCERIES"],
    ["FOOD_AND_DRINK", "FOOD_AND_DRINK_COFFEE", "DINING"],
    ["RENT_AND_UTILITIES", "RENT_AND_UTILITIES_RENT", "HOUSING_RENT"],
    [
      "RENT_AND_UTILITIES",
      "RENT_AND_UTILITIES_TELEPHONE",
      "BILLS_INTERNET_AND_PHONE",
    ],
    ["LOAN_PAYMENTS", "LOAN_PAYMENTS_MORTGAGE_PAYMENT", "HOUSING_MORTGAGE"],
    ["LOAN_PAYMENTS", "LOAN_PAYMENTS_CREDIT_CARD_PAYMENT", "TRANSFERS"],
    ["LOAN_PAYMENTS", "LOAN_PAYMENTS_CAR_PAYMENT", "DEBT_AND_FEES_LOANS"],
    ["PERSONAL_CARE", "PERSONAL_CARE_GYMS_AND_FITNESS_CENTERS", "HEALTH_GYM"],
    ["TRANSFER_OUT", "TRANSFER_OUT_SAVINGS", "TRANSFERS"],
    ["LOAN_DISBURSEMENTS", "LOAN_DISBURSEMENTS_PERSONAL", "TRANSFERS"],
  ])("maps %s / %s to %s", (primary, detail, expected) => {
    expect(resolveCategory(row(detail, primary))).toBe(expected);
  });

  it("puts an override above the bank's category, below the user's", () => {
    const overrides = new Map([["t1", "OTHER" as const]]);
    const detail = "TRANSFER_OUT_ACCOUNT_TRANSFER";
    expect(resolveCategory(row(detail, "TRANSFER_OUT"), overrides)).toBe(
      "OTHER",
    );
    expect(
      resolveCategory(row(detail, "TRANSFER_OUT", "HOUSING_RENT"), overrides),
    ).toBe("HOUSING_RENT");
  });

  it("goes by the broad category when the detailed one is missing or new", () => {
    expect(resolveCategory(row(null, "TRAVEL"))).toBe("TRAVEL");
    expect(resolveCategory(row("TRAVEL_SPACE", "TRAVEL"))).toBe("TRAVEL");
  });

  it("falls back to Other", () => {
    expect(resolveCategory(row(null))).toBe("OTHER");
    expect(resolveCategory(row("NEW_THING", "NEW"))).toBe("OTHER");
  });
});

describe("isWithin", () => {
  it("counts a subcategory toward its main category, not the reverse", () => {
    expect(isWithin("HOUSING_RENT", "HOUSING")).toBe(true);
    expect(isWithin("HOUSING", "HOUSING")).toBe(true);
    expect(isWithin("HOUSING", "HOUSING_RENT")).toBe(false);
  });

  it("keeps custom categories apart", () => {
    expect(isWithin("CUSTOM_KIDS_TOYS", "CUSTOM_KIDS")).toBe(false);
  });
});

describe("buildCategoryWhere", () => {
  const [byUser, byOverride, byDetail, byPrimary] = [0, 1, 2, 3];
  const branches = (categories: string[]) =>
    buildCategoryWhere(categories).OR as Record<string, unknown>[];

  it("includes the subcategories of a main category", () => {
    const where = branches(["HOUSING"]);
    expect(where[byUser]).toEqual({
      userCategory: {
        in: ["HOUSING", "HOUSING_RENT", "HOUSING_MORTGAGE", "HOUSING_HOME"],
      },
    });
    expect(where[byDetail]).toEqual({
      userCategory: null,
      id: { notIn: [] },
      personalFinanceCategoryDetail: {
        in: ["LOAN_PAYMENTS_MORTGAGE_PAYMENT", "RENT_AND_UTILITIES_RENT"],
      },
    });
  });

  it("matches rows without a Plaid category only for Other", () => {
    const noPlaidCategory = '{"personalFinanceCategory":null}';
    expect(JSON.stringify(branches(["OTHER"])[byPrimary])).toContain(
      noPlaidCategory,
    );
    expect(JSON.stringify(branches(["HOUSING"])[byPrimary])).not.toContain(
      noPlaidCategory,
    );
  });

  it("goes by an override instead of the bank's category", () => {
    const where = buildCategoryWhere(
      ["OTHER"],
      new Map([
        ["venmo", "OTHER" as const],
        ["card", "DEBT_AND_FEES" as const],
      ]),
    ).OR as Record<string, unknown>[];
    expect(where[byOverride].id).toEqual({ in: ["venmo"] });
    expect(where[byDetail].id).toEqual({ notIn: ["venmo", "card"] });
    expect(where[byPrimary].id).toEqual({ notIn: ["venmo", "card"] });
  });

  it("matches a custom category by name", () => {
    expect(branches(["CUSTOM_KIDS"])[byUser]).toEqual({
      userCategory: { in: ["CUSTOM_KIDS"] },
    });
  });
});

describe("categorySchema", () => {
  it("accepts our categories and existing custom ones", () => {
    expect(categorySchema.safeParse("HOUSING_RENT").success).toBe(true);
    expect(categorySchema.safeParse("CUSTOM_KIDS").success).toBe(true);
  });

  it("rejects Plaid's categories and anything made up", () => {
    for (const value of [
      "FOOD_AND_DRINK_COFFEE",
      "SUBSCRIPTION",
      "",
      "toString",
    ]) {
      expect(categorySchema.safeParse(value).success).toBe(false);
    }
  });
});
