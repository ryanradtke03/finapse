import type { Category, CategoryValue } from "@finapse/types";
import type { Prisma } from "@prisma/client";
import { z } from "zod";

// Finapse has its own short list of categories (see @finapse/types). Plaid's
// are stored as they arrive and mapped to ours when read, so changing the
// mapping never needs a re-sync.

const CATEGORIES: Record<Category, true> = {
  INCOME: true,
  HOUSING: true,
  HOUSING_RENT: true,
  HOUSING_MORTGAGE: true,
  HOUSING_HOME: true,
  BILLS: true,
  BILLS_POWER_AND_WATER: true,
  BILLS_INTERNET_AND_PHONE: true,
  BILLS_INSURANCE: true,
  GROCERIES: true,
  DINING: true,
  TRANSPORTATION: true,
  TRANSPORTATION_GAS: true,
  TRANSPORTATION_TRANSIT: true,
  TRANSPORTATION_PARKING_AND_TOLLS: true,
  TRANSPORTATION_CAR_REPAIRS: true,
  SHOPPING: true,
  ENTERTAINMENT: true,
  HEALTH: true,
  HEALTH_MEDICAL: true,
  HEALTH_PHARMACY: true,
  HEALTH_GYM: true,
  PERSONAL_CARE: true,
  TRAVEL: true,
  DEBT_AND_FEES: true,
  DEBT_AND_FEES_LOANS: true,
  DEBT_AND_FEES_BANK_FEES: true,
  DEBT_AND_FEES_TAXES: true,
  TRANSFERS: true,
  OTHER: true,
};

/** Plaid's broad categories. Used unless the detailed one is listed below. */
const PLAID_PRIMARY: Record<string, Category> = {
  INCOME: "INCOME",
  TRANSFER_IN: "TRANSFERS",
  TRANSFER_OUT: "TRANSFERS",
  // Borrowed money has to be paid back, so it isn't income.
  LOAN_DISBURSEMENTS: "TRANSFERS",
  LOAN_PAYMENTS: "DEBT_AND_FEES_LOANS",
  BANK_FEES: "DEBT_AND_FEES_BANK_FEES",
  ENTERTAINMENT: "ENTERTAINMENT",
  FOOD_AND_DRINK: "DINING",
  GENERAL_MERCHANDISE: "SHOPPING",
  HOME_IMPROVEMENT: "HOUSING_HOME",
  MEDICAL: "HEALTH_MEDICAL",
  PERSONAL_CARE: "PERSONAL_CARE",
  GENERAL_SERVICES: "OTHER",
  GOVERNMENT_AND_NON_PROFIT: "OTHER",
  TRANSPORTATION: "TRANSPORTATION",
  TRAVEL: "TRAVEL",
  RENT_AND_UTILITIES: "BILLS",
  OTHER: "OTHER",
};

/**
 * Plaid's detailed categories that belong somewhere else than their group. Card
 * payments and transfers can still turn out to be spending, which depends on
 * the user's other accounts: see findTransferCategories.
 */
const PLAID_DETAILED: Record<string, Category> = {
  // Card purchases are already counted on the card, so paying it off is a
  // transfer. Counting it too would double the spending.
  LOAN_PAYMENTS_CREDIT_CARD_PAYMENT: "TRANSFERS",
  LOAN_PAYMENTS_MORTGAGE_PAYMENT: "HOUSING_MORTGAGE",
  FOOD_AND_DRINK_GROCERIES: "GROCERIES",
  MEDICAL_PHARMACIES_AND_SUPPLEMENTS: "HEALTH_PHARMACY",
  MEDICAL_VETERINARY_SERVICES: "OTHER",
  PERSONAL_CARE_GYMS_AND_FITNESS_CENTERS: "HEALTH_GYM",
  GENERAL_SERVICES_AUTOMOTIVE: "TRANSPORTATION_CAR_REPAIRS",
  GENERAL_SERVICES_INSURANCE: "BILLS_INSURANCE",
  GOVERNMENT_AND_NON_PROFIT_TAX_PAYMENT: "DEBT_AND_FEES_TAXES",
  TRANSPORTATION_GAS: "TRANSPORTATION_GAS",
  TRANSPORTATION_BIKES_AND_SCOOTERS: "TRANSPORTATION_TRANSIT",
  TRANSPORTATION_PUBLIC_TRANSIT: "TRANSPORTATION_TRANSIT",
  TRANSPORTATION_TAXIS_AND_RIDE_SHARES: "TRANSPORTATION_TRANSIT",
  TRANSPORTATION_PARKING: "TRANSPORTATION_PARKING_AND_TOLLS",
  TRANSPORTATION_TOLLS: "TRANSPORTATION_PARKING_AND_TOLLS",
  RENT_AND_UTILITIES_RENT: "HOUSING_RENT",
  RENT_AND_UTILITIES_GAS_AND_ELECTRICITY: "BILLS_POWER_AND_WATER",
  RENT_AND_UTILITIES_SEWAGE_AND_WASTE_MANAGEMENT: "BILLS_POWER_AND_WATER",
  RENT_AND_UTILITIES_WATER: "BILLS_POWER_AND_WATER",
  RENT_AND_UTILITIES_INTERNET_AND_CABLE: "BILLS_INTERNET_AND_PHONE",
  RENT_AND_UTILITIES_TELEPHONE: "BILLS_INTERNET_AND_PHONE",
};

const CATEGORY_IDS = Object.keys(CATEGORIES);
const CUSTOM_PATTERN = /^CUSTOM_[A-Z0-9_]+$/;

function isCategoryValue(value: string): value is CategoryValue {
  return CATEGORY_IDS.includes(value) || CUSTOM_PATTERN.test(value);
}

/** A category sent by a client: one of ours, or an existing custom one. */
export const categorySchema = z
  .string()
  .refine(isCategoryValue, "Unknown category");

interface CategorizedRow {
  id: string;
  userCategory?: string | null;
  personalFinanceCategory: string | null;
  personalFinanceCategoryDetail: string | null;
}

/** Categories that depend on more than the transaction itself, by id. */
export type CategoryOverrides = ReadonlyMap<string, Category>;

/**
 * A transaction's category: the user's choice, else what its other
 * transactions say (`overrides`), else Plaid's mapped to ours.
 */
export function resolveCategory(
  row: CategorizedRow,
  overrides?: CategoryOverrides,
): CategoryValue {
  // Every write is validated, so what is stored is one of ours.
  if (row.userCategory) return row.userCategory as CategoryValue;
  return (
    overrides?.get(row.id) ??
    PLAID_DETAILED[row.personalFinanceCategoryDetail ?? ""] ??
    PLAID_PRIMARY[row.personalFinanceCategory ?? ""] ??
    "OTHER"
  );
}

/** Whether `category` is `parent` or one of its subcategories. */
export function isWithin(category: string, parent: string): boolean {
  if (category === parent) return true;
  // Custom categories have no levels: "Kids" doesn't include "Kids Toys".
  return !CUSTOM_PATTERN.test(parent) && category.startsWith(`${parent}_`);
}

/** "HOUSING_RENT" gives "HOUSING". Custom categories stand on their own. */
export function getMainCategory(category: string): string {
  // Main categories are listed ahead of their subcategories.
  return (
    Object.keys(CATEGORIES).find((main) => isWithin(category, main)) ?? category
  );
}

/**
 * The query form of resolveCategory: transactions in any of `categories`,
 * including their subcategories.
 */
export function buildCategoryWhere(
  categories: string[],
  overrides: CategoryOverrides = new Map(),
): Prisma.TransactionWhereInput {
  const isWanted = (category: string) =>
    categories.some((parent) => isWithin(category, parent));
  const plaidCodes = (mapping: Record<string, Category>) =>
    Object.keys(mapping).filter((code) => isWanted(mapping[code]));

  const matches: Prisma.TransactionWhereInput[] = [
    { personalFinanceCategory: { in: plaidCodes(PLAID_PRIMARY) } },
  ];
  if (isWanted("OTHER")) {
    matches.push(
      { personalFinanceCategory: null },
      { personalFinanceCategory: { notIn: Object.keys(PLAID_PRIMARY) } },
    );
  }

  const overridden = [...overrides.keys()];

  return {
    OR: [
      {
        userCategory: {
          in: [
            ...categories.filter((value) => CUSTOM_PATTERN.test(value)),
            ...CATEGORY_IDS.filter(isWanted),
          ],
        },
      },
      {
        userCategory: null,
        id: { in: overridden.filter((id) => isWanted(overrides.get(id)!)) },
      },
      {
        userCategory: null,
        id: { notIn: overridden },
        personalFinanceCategoryDetail: { in: plaidCodes(PLAID_DETAILED) },
      },
      {
        userCategory: null,
        id: { notIn: overridden },
        AND: [
          // SQL's NOT IN never matches null, so null is spelled out.
          {
            OR: [
              { personalFinanceCategoryDetail: null },
              {
                personalFinanceCategoryDetail: {
                  notIn: Object.keys(PLAID_DETAILED),
                },
              },
            ],
          },
          { OR: matches },
        ],
      },
    ],
  };
}
