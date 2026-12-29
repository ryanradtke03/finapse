import type { CategoryValue, SpendingTrends } from "@finapse/types";
import { getMainCategory } from "../../lib/categories";
import { roundToCents, summarize, type SummaryRow } from "./summary";

// Compares a calendar month with what the user usually spends, by main
// category. "Usual" is the median of recent months, so one big trip or repair
// doesn't move it.

/** How many earlier months "usual" is based on. */
const MAX_MONTHS = 6;
const MIN_MONTHS = 3;

/** Too early to compare, so these days look back at the month before. */
const LOOK_BACK_DAYS = 7;

// A category stands out when it is off by at least both. Starting guesses, to
// be tuned on real data.
const MIN_CHANGE = 25;
const MIN_CHANGE_RATIO = 0.2;

const MAX_CHANGES = 3;

const NOT_SPENDING = new Set(["INCOME", "TRANSFERS"]);

/** A bill posting two days late would look like a change until the month ends. */
const BILL_CATEGORIES = new Set(["HOUSING", "BILLS", "DEBT_AND_FEES"]);

interface Period {
  /** YYYY-MM-DD, inclusive */
  startDate: string;
  /** YYYY-MM-DD, inclusive */
  endDate: string;
}

export interface TrendMonths {
  current: Period;
  isFullMonth: boolean;
  /** The same stretch of each earlier month, oldest first. */
  previous: Period[];
}

export interface TrendRow extends SummaryRow {
  accountId: string;
}

interface TrendsInput {
  months: TrendMonths;
  rows: TrendRow[];
  /** Date of the first transaction from the bank, by account. */
  historyStarts: ReadonlyMap<string, string>;
}

/** The first `days` days of a month, or all of it. Months can be negative. */
function monthPeriod(year: number, month: number, days = 31): Period {
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return {
    startDate: toISO(new Date(Date.UTC(year, month, 1))),
    endDate: toISO(new Date(Date.UTC(year, month, Math.min(days, lastDay)))),
  };
}

function toISO(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** Which month to look at, how far into it, and what to compare it with. */
export function getTrendMonths(today: string): TrendMonths {
  const [year, month, day] = today.split("-").map(Number);
  const isFullMonth = day <= LOOK_BACK_DAYS;
  const current = month - 1 - (isFullMonth ? 1 : 0);
  const days = isFullMonth ? undefined : day;

  return {
    current: monthPeriod(year, current, days),
    isFullMonth,
    previous: Array.from({ length: MAX_MONTHS }, (_, i) =>
      monthPeriod(year, current - MAX_MONTHS + i, days),
    ),
  };
}

export function findTrends({
  months,
  rows,
  historyStarts,
}: TrendsInput): SpendingTrends {
  const { current, isFullMonth, previous } = months;
  const result = { period: current, isFullMonth };

  const historyStart = findHistoryStart(rows, historyStarts);
  const comparable = previous.filter(
    ({ startDate }) => historyStart !== null && startDate >= historyStart,
  );
  if (comparable.length < MIN_MONTHS) {
    return {
      ...result,
      hasEnoughHistory: false,
      startsOn: historyStart && findStartDate(historyStart),
      changes: [],
    };
  }

  const spent = sumByMainCategory(rows, current);
  const spentBefore = comparable.map((month) => sumByMainCategory(rows, month));
  const categories = new Set(
    [spent, ...spentBefore].flatMap((totals) => [...totals.keys()]),
  );

  const changes = [...categories]
    .filter(
      (category) =>
        !NOT_SPENDING.has(category) &&
        (isFullMonth || !BILL_CATEGORIES.has(category)),
    )
    .map((category) => ({
      category: category as CategoryValue,
      current: spent.get(category) ?? 0,
      usual: median(spentBefore.map((totals) => totals.get(category) ?? 0)),
    }))
    .filter(({ current, usual }) => standsOut(current, usual))
    .sort(
      (a, b) => Math.abs(b.current - b.usual) - Math.abs(a.current - a.usual),
    )
    .slice(0, MAX_CHANGES);

  return { ...result, hasEnoughHistory: true, startsOn: null, changes };
}

/**
 * The first day that every account used for spending has history for. Before
 * it, an account that was added later would look like a jump in spending. Null
 * when no account has any.
 */
function findHistoryStart(
  rows: TrendRow[],
  historyStarts: ReadonlyMap<string, string>,
): string | null {
  const spendingAccounts = new Set(
    rows
      .filter((row) => row.amount > 0 && !NOT_SPENDING.has(row.category))
      .map((row) => row.accountId),
  );
  return [...spendingAccounts]
    .flatMap((id) => historyStarts.get(id) ?? [])
    .reduce<
      string | null
    >((latest, date) => (latest === null || date > latest ? date : latest), null);
}

/** The first day there will be enough full months to compare with. */
function findStartDate(historyStart: string): string {
  const [year, month, day] = historyStart.split("-").map(Number);
  const firstFullMonth = day === 1 ? month - 1 : month;
  return toISO(
    new Date(Date.UTC(year, firstFullMonth + MIN_MONTHS, LOOK_BACK_DAYS + 1)),
  );
}

function sumByMainCategory(
  rows: TrendRow[],
  { startDate, endDate }: Period,
): Map<string, number> {
  const inPeriod = rows.filter(({ date }) => {
    const day = toISO(date);
    return day >= startDate && day <= endDate;
  });
  const totals = new Map<string, number>();
  // The same rules as the dashboard's totals, so the two agree.
  const { byCategory } = summarize(inPeriod, { includeTransfers: false });
  for (const { category, total } of byCategory) {
    const main = getMainCategory(category);
    totals.set(main, roundToCents((totals.get(main) ?? 0) + total));
  }
  return totals;
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1
    ? sorted[middle]
    : roundToCents((sorted[middle - 1] + sorted[middle]) / 2);
}

function standsOut(current: number, usual: number): boolean {
  const change = Math.abs(current - usual);
  return (
    change >= MIN_CHANGE && change >= Math.max(0, usual) * MIN_CHANGE_RATIO
  );
}
