import type {
  Category,
  CategoryValue,
  MainCategory,
  Subcategory,
} from "@finapse/types";
import type { TransactionSummary } from "../api/transactions";

// Names and structure of Finapse's categories. Which one a transaction gets is
// decided by the API (`effectiveCategory`). Colors live in styles/tokens.css.

/** In the order pickers and filters list them. */
const MAIN_LABELS: Record<MainCategory, string> = {
  INCOME: "Income",
  HOUSING: "Housing",
  BILLS: "Bills & utilities",
  GROCERIES: "Groceries",
  DINING: "Dining out",
  TRANSPORTATION: "Transportation",
  SHOPPING: "Shopping",
  ENTERTAINMENT: "Entertainment",
  HEALTH: "Health & fitness",
  PERSONAL_CARE: "Personal care",
  TRAVEL: "Travel",
  DEBT_AND_FEES: "Debt & fees",
  TRANSFERS: "Transfers",
  OTHER: "Other",
};

const SUBCATEGORY_LABELS: Record<Subcategory, string> = {
  HOUSING_RENT: "Rent",
  HOUSING_MORTGAGE: "Mortgage",
  HOUSING_HOME: "Home",
  BILLS_POWER_AND_WATER: "Power & water",
  BILLS_INTERNET_AND_PHONE: "Internet & phone",
  BILLS_INSURANCE: "Insurance",
  TRANSPORTATION_GAS: "Gas",
  TRANSPORTATION_TRANSIT: "Transit & rideshare",
  TRANSPORTATION_PARKING_AND_TOLLS: "Parking & tolls",
  TRANSPORTATION_CAR_REPAIRS: "Car repairs",
  HEALTH_MEDICAL: "Medical",
  HEALTH_PHARMACY: "Pharmacy",
  HEALTH_GYM: "Gym",
  DEBT_AND_FEES_LOANS: "Loan payments",
  DEBT_AND_FEES_BANK_FEES: "Bank fees",
  DEBT_AND_FEES_TAXES: "Taxes",
};

const LABELS: Record<string, string> = {
  ...MAIN_LABELS,
  ...SUBCATEGORY_LABELS,
} satisfies Record<Category, string>;

const CUSTOM_PREFIX = "CUSTOM_";

const MAIN_CATEGORIES = Object.keys(MAIN_LABELS) as MainCategory[];
const SUBCATEGORIES = Object.keys(SUBCATEGORY_LABELS) as Subcategory[];

/** Main categories with their subcategories, in display order. */
export const CATEGORY_TREE = MAIN_CATEGORIES.map((main) => ({
  main,
  subcategories: SUBCATEGORIES.filter((value) => isWithin(value, main)),
}));

/** Money that isn't spending, so it can't have a budget. */
export const NON_SPENDING_CATEGORIES: CategoryValue[] = ["INCOME", "TRANSFERS"];

/** One a user made up before the list was fixed, such as "CUSTOM_KIDS". */
export function isCustomCategory(value: string): boolean {
  return value.startsWith(CUSTOM_PREFIX);
}

/** Whether `category` is `parent` or one of its subcategories. */
export function isWithin(category: string, parent: string): boolean {
  if (category === parent) return true;
  // Custom categories have no levels: "Kids" doesn't include "Kids Toys".
  return !isCustomCategory(parent) && category.startsWith(`${parent}_`);
}

/** "HOUSING_RENT" gives "HOUSING". Custom categories stand on their own. */
export function getMainCategory(value: string): string {
  return MAIN_CATEGORIES.find((main) => isWithin(value, main)) ?? value;
}

export function hasSubcategories(value: string): boolean {
  return CATEGORY_TREE.some(
    ({ main, subcategories }) => main === value && subcategories.length > 0,
  );
}

export function getCategoryLabel(value: string): string {
  if (LABELS[value]) return LABELS[value];
  // "CUSTOM_DATE_NIGHT" gives "Date Night".
  const name = isCustomCategory(value)
    ? value.slice(CUSTOM_PREFIX.length)
    : value;
  return name
    .toLowerCase()
    .split("_")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

/** A CSS color. Subcategories share the color of their main category. */
export function getCategoryColor(value: string): string {
  const main = getMainCategory(value);
  const name = main in MAIN_LABELS ? main : "CUSTOM";
  return `var(--color-category-${name.toLowerCase().replaceAll("_", "-")})`;
}

/** Spending per main category, biggest first. */
export function sumByMainCategory(
  byCategory: TransactionSummary["byCategory"],
): TransactionSummary["byCategory"] {
  const totals = new Map<string, { total: number; count: number }>();
  for (const { category, total, count } of byCategory) {
    const main = getMainCategory(category);
    const sum = totals.get(main) ?? { total: 0, count: 0 };
    totals.set(main, { total: sum.total + total, count: sum.count + count });
  }
  return [...totals]
    .map(([category, sum]) => ({ category, ...sum }))
    .sort((a, b) => b.total - a.total);
}
