import type { Budget } from "@finapse/types";
import type { TransactionSummary } from "../api/transactions";
import {
  getCategoryLabel,
  getMainCategory,
  isWithin,
  NON_SPENDING_CATEGORIES,
  sumByMainCategory,
} from "./categories";
import { todayISO } from "./dateRanges";
import {
  formatMoney,
  formatMonth,
  formatWholeBalance,
  formatWholeMoney,
  parseCalendarDate,
} from "./format";

type CategorySpending = TransactionSummary["byCategory"];

/** First and last day of a month, as YYYY-MM-DD. */
export interface Month {
  startDate: string;
  endDate: string;
}

export interface BudgetUsage {
  budget: Budget;
  limit: number;
  spent: number;
}

export type UsageTone = "normal" | "warning" | "danger";

/** Spending in a category. A main one includes its subcategories. */
export function getSpentOn(
  budgetCategory: string,
  byCategory: CategorySpending,
): number {
  return byCategory
    .filter((row) => isWithin(row.category, budgetCategory))
    .reduce((sum, row) => sum + row.total, 0);
}

/** Every budget with its spending, closest to (or furthest past) its limit first. */
export function getBudgetUsage(
  budgets: Budget[],
  byCategory: CategorySpending,
): BudgetUsage[] {
  const share = ({ spent, limit }: BudgetUsage) =>
    limit > 0 ? spent / limit : 0;

  return budgets
    .map((budget) => ({
      budget,
      limit: Number(budget.limitAmount),
      spent: getSpentOn(budget.category, byCategory),
    }))
    .sort((a, b) => share(b) - share(a));
}

/**
 * All limits together. A budget for Rent is already part of one for Housing, so
 * it doesn't add to the total.
 */
export function getTotalLimit(budgets: Budget[]): number {
  return budgets
    .filter(
      (budget) =>
        !budgets.some(
          (other) =>
            other.id !== budget.id && isWithin(budget.category, other.category),
        ),
    )
    .reduce((sum, budget) => sum + Number(budget.limitAmount), 0);
}

/**
 * Spending that no budget covers, biggest first. Shown per main category,
 * unless part of it has a budget: then only the uncovered parts are listed.
 */
export function getUnbudgeted(
  budgets: Budget[],
  byCategory: CategorySpending,
): CategorySpending {
  const uncovered = byCategory.filter(
    ({ category, total }) =>
      // Below zero after a refund: nothing to budget for.
      total > 0 &&
      !NON_SPENDING_CATEGORIES.some((value) => value === category) &&
      !budgets.some((b) => isWithin(category, b.category)),
  );
  const isPartlyBudgeted = ({ category }: CategorySpending[number]) =>
    budgets.some((b) => isWithin(b.category, getMainCategory(category)));

  return [
    ...uncovered.filter(isPartlyBudgeted),
    ...sumByMainCategory(uncovered.filter((row) => !isPartlyBudgeted(row))),
  ].sort((a, b) => b.total - a.total);
}

/** Warns from 80% of the limit; danger once it is passed. */
export function getUsageTone(spent: number, limit: number): UsageTone {
  if (spent > limit) return "danger";
  if (limit > 0 && spent / limit >= 0.8) return "warning";
  return "normal";
}

function getMonthPhase({ startDate, endDate }: Month, today: string) {
  if (endDate < today) return "past";
  if (startDate > today) return "future";
  return "current";
}

function describeDaysLeft(endDate: string, today: string): string {
  const days = Math.round(
    (parseCalendarDate(endDate).getTime() -
      parseCalendarDate(today).getTime()) /
      86_400_000,
  );
  if (days === 0) return "and today is the last day";
  return `with ${days} day${days === 1 ? "" : "s"} to go`;
}

/** The label and sentence around the hero's "left to spend" figure. */
export function describeMonth(
  spent: number,
  limit: number,
  month: Month,
  today = todayISO(),
): { title: string; description: string } {
  const phase = getMonthPhase(month, today);
  const amounts = `${formatWholeBalance(spent)} of ${formatWholeMoney(limit)}`;

  const underTitle = phase === "past" ? "Left over" : "Left to spend";
  const title = spent > limit ? "Over budget" : underTitle;

  const description = {
    past: `You spent ${amounts}.`,
    current: `You've spent ${amounts}, ${describeDaysLeft(month.endDate, today)}.`,
    future: `You've spent ${amounts}. This month hasn't started yet.`,
  }[phase];

  return { title, description };
}

/** "You've spent $1,030 on Dining out so far in December." */
export function describeCategorySpending(
  category: string,
  spent: number,
  month: Month,
  today = todayISO(),
): string {
  const spending = `${formatWholeBalance(spent)} on ${getCategoryLabel(category)}`;

  if (getMonthPhase(month, today) === "past") {
    return `You spent ${spending} in ${formatMonth(month.startDate)}.`;
  }
  const monthName = parseCalendarDate(month.startDate).toLocaleDateString(
    undefined,
    { month: "long" },
  );
  return `You've spent ${spending} so far in ${monthName}.`;
}

/** How a limit appears in the form: "$850", "$1,100.50". */
export function formatLimit(limit: number): string {
  return Number.isInteger(limit) ? formatWholeMoney(limit) : formatMoney(limit);
}

/** Reads what someone typed as a limit: "850", "$1,200.50". Null if invalid. */
export function parseLimit(input: string): number | null {
  const amount = Number(input.replace(/[$,\s]/g, ""));
  return Number.isFinite(amount) && amount >= 0.01 ? amount : null;
}
