import type { Transaction } from "@finapse/types";
import { todayISO } from "./dateRanges";
import { formatMoney, parseCalendarDate } from "./format";

/** Cleaned-up merchant name when the bank gives one, else the raw description. */
export function getMerchantName(
  transaction: Pick<Transaction, "merchantName" | "name">,
): string {
  return transaction.merchantName ?? transaction.name;
}

/** "237 transactions, $1,811.40 more in than out" */
export function describeTotals(count: number, net: number): string {
  const counted = `${count.toLocaleString()} ${count === 1 ? "transaction" : "transactions"}`;
  if (net === 0) return counted;
  const direction = net < 0 ? "more in than out" : "more out than in";
  return `${counted}, ${formatMoney(net)} ${direction}`;
}

interface TransactionDay {
  /** YYYY-MM-DD */
  date: string;
  transactions: Transaction[];
  /** Signed like transaction amounts: positive is net money out. */
  net: number;
}

/** Groups a list that is already sorted by date, keeping its order. */
export function groupByDay(transactions: Transaction[]): TransactionDay[] {
  const days: TransactionDay[] = [];
  for (const transaction of transactions) {
    const date = transaction.date.slice(0, 10);
    let day = days.at(-1);
    if (day?.date !== date) {
      day = { date, transactions: [], net: 0 };
      days.push(day);
    }
    day.transactions.push(transaction);
    day.net += Number(transaction.amount);
  }
  return days;
}

/** "Today" or "Monday, Dec 28" */
export function formatDayHeading(date: string): string {
  if (date === todayISO()) return "Today";
  return parseCalendarDate(date).toLocaleDateString(undefined, {
    weekday: "long",
    month: "short",
    day: "numeric",
  });
}
