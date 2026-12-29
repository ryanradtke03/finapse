import type { Category } from "@finapse/types";
import { resolveCategory } from "../../lib/categories";

// Plaid's category alone can't say whether money left the user's own accounts.
// A card payment is a transfer only if the purchases it pays for are here too,
// and Venmo or Zelle looks the same as moving money to savings. What settles it
// is whether the same amount arrived in another connected account.

const DAY_MS = 86_400_000;

/** How far apart the two sides of a transfer can post: weekends and holidays. */
const MAX_DAYS_APART = 5;

const CARD_PAYMENT = "LOAN_PAYMENTS_CREDIT_CARD_PAYMENT";

/** Counted as spending unless the money turns up in another account. */
const LEAVES_THE_USER = new Set([
  "TRANSFER_OUT_ACCOUNT_TRANSFER", // includes Venmo and Zelle
  "TRANSFER_OUT_TRANSFER_OUT_FROM_APPS",
  "TRANSFER_OUT_WIRE",
  "TRANSFER_OUT_OTHER_TRANSFER_OUT",
  "TRANSFER_OUT_WITHDRAWAL",
]);

/** Categories Plaid gives the receiving side. A refund has none of these. */
const RECEIVING_CATEGORIES = new Set<string>([
  "TRANSFERS",
  "DEBT_AND_FEES_LOANS",
  "OTHER",
]);

export interface TransferRow {
  id: string;
  accountId: string;
  accountType: string;
  date: Date;
  /** Positive is money out. */
  amount: number;
  personalFinanceCategory: string | null;
  personalFinanceCategoryDetail: string | null;
}

/**
 * Categories for the transactions Plaid's own category gets wrong, by id. The
 * user's choice still wins (see resolveCategory).
 *
 * - Card payments: Debt & fees when the card isn't connected, since its
 *   purchases aren't counted anywhere else.
 * - Payments to people and cash withdrawals: Other, unless the money went to
 *   another connected account.
 * - The receiving side of either: Transfers, however Plaid labeled it.
 */
export function findTransferCategories(
  rows: TransferRow[],
  now = new Date(),
): Map<string, Category> {
  const categories = new Map<string, Category>();
  const paired = pairTransfers(rows);
  const hasCard = rows.some((row) => row.accountType === "credit");

  for (const row of rows) {
    const isCard = row.accountType === "credit";
    const detail = row.personalFinanceCategoryDetail ?? "";

    if (paired.has(row.id)) {
      categories.set(row.id, "TRANSFERS");
    } else if (row.amount < 0) {
      // A payment arriving on a card, whatever kind of loan Plaid calls it.
      if (isCard && row.personalFinanceCategory === "LOAN_PAYMENTS") {
        categories.set(row.id, "TRANSFERS");
      }
    } else if (detail === CARD_PAYMENT) {
      // The card's side can post days later. Until then, assume it will.
      const mayStillArrive =
        hasCard && daysBetween(now, row.date) <= MAX_DAYS_APART;
      if (!isCard && !mayStillArrive) categories.set(row.id, "DEBT_AND_FEES");
    } else if (LEAVES_THE_USER.has(detail)) {
      categories.set(row.id, "OTHER");
    }
  }

  return categories;
}

/** Ids of both sides of every transfer between two of these accounts. */
function pairTransfers(rows: TransferRow[]): Set<string> {
  const arrivals = new Map<number, TransferRow[]>();
  for (const row of rows) {
    if (row.amount >= 0 || !RECEIVING_CATEGORIES.has(resolveCategory(row))) {
      continue;
    }
    const cents = toCents(row.amount);
    arrivals.set(cents, [...(arrivals.get(cents) ?? []), row]);
  }

  const pairs = rows
    .filter((row) => row.amount > 0 && isTransferOut(row))
    .flatMap((from) =>
      (arrivals.get(toCents(from.amount)) ?? [])
        .filter(
          (to) =>
            to.accountId !== from.accountId &&
            (to.accountType === "credit" || !isCardPayment(from)),
        )
        .map((to) => ({ from, to, days: daysBetween(from.date, to.date) })),
    )
    .filter(({ days }) => days <= MAX_DAYS_APART)
    // Closest first. On a tie, one Plaid is sure about beats a possible Venmo.
    .sort(
      (a, b) =>
        a.days - b.days || Number(isUnsure(a.from)) - Number(isUnsure(b.from)),
    );

  const paired = new Set<string>();
  for (const { from, to } of pairs) {
    if (paired.has(from.id) || paired.has(to.id)) continue;
    paired.add(from.id).add(to.id);
  }
  return paired;
}

function isCardPayment(row: TransferRow): boolean {
  return row.personalFinanceCategoryDetail === CARD_PAYMENT;
}

function isTransferOut(row: TransferRow): boolean {
  return row.personalFinanceCategory === "TRANSFER_OUT" || isCardPayment(row);
}

function isUnsure(row: TransferRow): boolean {
  return LEAVES_THE_USER.has(row.personalFinanceCategoryDetail ?? "");
}

function toCents(amount: number): number {
  return Math.round(Math.abs(amount) * 100);
}

function daysBetween(a: Date, b: Date): number {
  return Math.abs(a.getTime() - b.getTime()) / DAY_MS;
}
