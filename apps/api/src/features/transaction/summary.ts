export interface SummaryRow {
  date: Date;
  /** Positive is money out. */
  amount: number;
  category: string;
  accountType: string;
}

/**
 * Whether money in is earned, rather than a refund of something bought. Money
 * in under a spending category is a refund. "Other" and custom categories could
 * be either, so there it goes by the account: cards only receive refunds.
 */
function isIncome({ category, accountType }: SummaryRow): boolean {
  if (category === "INCOME" || category === "TRANSFERS") return true;
  const isUnclear = category === "OTHER" || category.startsWith("CUSTOM_");
  return isUnclear && accountType !== "credit";
}

/** Adding up cents as floats drifts: 0.1 + 0.2 - 0.3 isn't 0. */
export function roundToCents(amount: number): number {
  // Adding 0 turns -0 into 0.
  return Math.round(amount * 100) / 100 + 0;
}

/**
 * Totals per category and per day. Refunds are taken off the spending in their
 * category, which goes below zero when more came back than went out. Transfers
 * are money moving between the user's own accounts or paying off a card, not
 * spending or income, so they are left out unless asked for.
 */
export function summarize(
  rows: SummaryRow[],
  { includeTransfers }: { includeTransfers: boolean },
) {
  const categories = new Map<string, { total: number; count: number }>();
  const days = new Map<string, { spending: number; income: number }>();
  let totalSpent = 0;
  let totalIncome = 0;

  for (const row of rows) {
    const { date, amount, category } = row;
    if (amount === 0) continue;
    if (category === "TRANSFERS" && !includeTransfers) continue;

    const dayKey = date.toISOString().slice(0, 10);
    const day = days.get(dayKey) ?? { spending: 0, income: 0 };
    days.set(dayKey, day);

    if (amount < 0 && isIncome(row)) {
      day.income -= amount;
      totalIncome -= amount;
      continue;
    }

    day.spending += amount;
    totalSpent += amount;
    const entry = categories.get(category) ?? { total: 0, count: 0 };
    entry.total += amount;
    entry.count += 1;
    categories.set(category, entry);
  }

  return {
    byCategory: Array.from(categories, ([category, { total, count }]) => ({
      category,
      total: roundToCents(total),
      count,
    }))
      .filter(({ total }) => total !== 0)
      .sort((a, b) => b.total - a.total),
    byDay: Array.from(days, ([date, { spending, income }]) => ({
      date,
      spending: roundToCents(spending),
      income: roundToCents(income),
    })).sort((a, b) => a.date.localeCompare(b.date)),
    totalSpent: roundToCents(totalSpent),
    totalIncome: roundToCents(totalIncome),
  };
}
