import type { TransactionSummary } from "../api/transactions";
import { formatWholeBalance } from "./format";

export interface Period {
  /** YYYY-MM-DD, inclusive */
  startDate: string;
  /** YYYY-MM-DD, inclusive */
  endDate: string;
}

interface Totals {
  spent: number;
  income: number;
  kept: number;
}

export interface SpendingReport extends Totals {
  period: Period;
  /** Days in the period, including any that haven't happened yet. */
  days: number;
  /** Days up to and including today. 0 when the period is still ahead. */
  elapsedDays: number;
  averagePerDay: number;
  /** The period before, up to the same day when this one is still running. */
  before?: Totals;
  /** One running total per day. */
  runningTotals: {
    date: string;
    current: number | null;
    previous: number | null;
  }[];
}

const DAY_MS = 86_400_000;

// A year half-typed into a date field reads as "0002", and one point per day
// since then would freeze the page.
const MAX_PERIOD_DAYS = 3660;

// Date-only strings parse as UTC and are written back as UTC, so these two
// never touch the local time zone or daylight saving.
function addDays(date: string, days: number): string {
  return new Date(Date.parse(date) + days * DAY_MS).toISOString().slice(0, 10);
}

/** Both ends included: a single day counts as 1. */
function countDays(startDate: string, endDate: string): number {
  return (Date.parse(endDate) - Date.parse(startDate)) / DAY_MS + 1;
}

/**
 * Fill in what the date filter leaves open. No end means today. Without a
 * usable start, `startDate` stays undefined and the data decides.
 */
export function resolvePeriod(
  { startDate, endDate }: Partial<Period>,
  today: string,
): Pick<Period, "endDate"> & Partial<Period> {
  const end =
    endDate && countDays(today, endDate) <= MAX_PERIOD_DAYS ? endDate : today;
  if (!startDate) return { endDate: end };
  const days = countDays(startDate, end);
  return days >= 1 && days <= MAX_PERIOD_DAYS
    ? { startDate, endDate: end }
    : { endDate: end };
}

/** The period of the same length that ends the day before this one starts. */
export function previousPeriod({ startDate, endDate }: Period): Period {
  return {
    startDate: addDays(startDate, -countDays(startDate, endDate)),
    endDate: addDays(startDate, -1),
  };
}

type DailyTotals = TransactionSummary["byDay"];

function sumDays(byDay: DailyTotals): Totals {
  const spent = byDay.reduce((sum, day) => sum + day.spending, 0);
  const income = byDay.reduce((sum, day) => sum + day.income, 0);
  return { spent, income, kept: income - spent };
}

/** Running total of spending for `days` days, quiet days included. */
function accumulate(
  byDay: DailyTotals,
  startDate: string,
  days: number,
): { date: string; total: number }[] {
  const spendingByDate = new Map(byDay.map((day) => [day.date, day.spending]));
  let total = 0;
  return Array.from({ length: days }, (_, i) => {
    const date = addDays(startDate, i);
    total += spendingByDate.get(date) ?? 0;
    return { date, total };
  });
}

interface SpendingReportInput {
  period: ReturnType<typeof resolvePeriod>;
  today: string;
  current: TransactionSummary;
  previous?: { period: Period; summary: TransactionSummary };
}

export function buildSpendingReport({
  period,
  today,
  current,
  previous,
}: SpendingReportInput): SpendingReport {
  const { endDate } = period;
  const startDate =
    period.startDate ??
    current.byDay.reduce(
      (first, day) => (day.date < first ? day.date : first),
      endDate,
    );
  const days = countDays(startDate, endDate);
  const lastDay = endDate < today ? endDate : today;
  const elapsedDays = Math.max(0, countDays(startDate, lastDay));

  const spent = current.totalSpent;
  const income = current.totalIncome;

  const previousRunning =
    previous &&
    accumulate(previous.summary.byDay, previous.period.startDate, days);

  return {
    period: { startDate, endDate },
    days,
    elapsedDays,
    spent,
    income,
    kept: income - spent,
    averagePerDay: spent / Math.max(1, elapsedDays),
    before:
      previous &&
      sumDays(
        previous.summary.byDay.filter(
          (day) => day.date < addDays(previous.period.startDate, elapsedDays),
        ),
      ),
    runningTotals: accumulate(current.byDay, startDate, days).map(
      ({ date, total }, i) => ({
        date,
        current: date <= today ? total : null,
        previous: previousRunning?.[i].total ?? null,
      }),
    ),
  };
}

export interface Trend {
  /** "8.9% less than before" */
  text: string;
  /** Absent when nothing changed. */
  change?: Change;
}

export interface Change {
  direction: "up" | "down";
  isGood: boolean;
}

type BetterWhen = "higher" | "lower";

/** Undefined when both round to the same dollar. */
export function getChange(
  current: number,
  before: number,
  better: BetterWhen,
): Change | undefined {
  const difference = Math.round(current) - Math.round(before);
  if (difference === 0) return undefined;
  const isUp = difference > 0;
  return {
    direction: isUp ? "up" : "down",
    isGood: isUp === (better === "higher"),
  };
}

export function getTrend(
  current: number,
  before: number,
  better: BetterWhen,
): Trend {
  const change = getChange(current, before, better);
  if (!change) return { text: "Same as before" };
  // A percentage of nothing, or across zero, says nothing useful.
  if (before <= 0 || current < 0) {
    return { text: `${formatWholeBalance(before)} before`, change };
  }

  const percent = Math.round(((current - before) / before) * 1000) / 10;
  if (percent === 0) return { text: "Same as before" };
  return {
    text: `${Math.abs(percent).toLocaleString()}% ${percent > 0 ? "more" : "less"} than before`,
    change,
  };
}

export interface CategorySpending {
  /** One category, or everything folded together. */
  categories: string[];
  total: number;
}

const TOP_CATEGORIES = 6;

/** The biggest categories, with the rest folded into one last entry. */
export function groupTopCategories(
  byCategory: TransactionSummary["byCategory"],
): CategorySpending[] {
  const sorted = [...byCategory].sort((a, b) => b.total - a.total);
  const top = sorted
    .slice(0, TOP_CATEGORIES)
    .map(({ category, total }) => ({ categories: [category], total }));
  const rest = sorted.slice(TOP_CATEGORIES);
  if (rest.length === 0) return top;
  return [
    ...top,
    {
      categories: rest.map((row) => row.category),
      total: rest.reduce((sum, row) => sum + row.total, 0),
    },
  ];
}
