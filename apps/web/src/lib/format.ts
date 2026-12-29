/** "$1,234.50". The sign is dropped; use formatSigned to keep it. */
export function formatMoney(value: number): string {
  return `$${Math.abs(value).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

/** "$1,235", for places where cents are noise. The sign is dropped. */
export function formatWholeMoney(value: number): string {
  return `$${Math.round(Math.abs(value)).toLocaleString()}`;
}

/** "$855", or "-$200" below zero. */
export function formatWholeBalance(value: number): string {
  const rounded = Math.round(value);
  return `${rounded < 0 ? "-" : ""}${formatWholeMoney(rounded)}`;
}

/** Balances: "$1,234.50", or "-$1,234.50" below zero. */
export function formatBalance(value: number): string {
  return `${value < 0 ? "-" : ""}${formatMoney(value)}`;
}

/**
 * Transaction amounts. The API stores money out as positive and money in as
 * negative, so 22.25 reads "-$22.25" and -4300 reads "+$4,300.00".
 */
export function formatTransactionAmount(amount: number): string {
  return `${amount < 0 ? "+" : "-"}${formatMoney(amount)}`;
}

/**
 * Calendar date from an ISO string, read as local midnight. Parsing
 * "2026-07-06" directly gives UTC, which is the day before in the Americas.
 */
export function parseCalendarDate(iso: string): Date {
  return new Date(`${iso.slice(0, 10)}T00:00:00`);
}

/** "Jul 6" */
export function formatShortDate(iso: string): string {
  return parseCalendarDate(iso).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

/** "July 6, 2026" */
export function formatLongDate(iso: string): string {
  return parseCalendarDate(iso).toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

/** "July 2026" */
export function formatMonth(iso: string): string {
  return parseCalendarDate(iso).toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  });
}

/** "July" */
export function formatMonthName(iso: string): string {
  return parseCalendarDate(iso).toLocaleDateString(undefined, {
    month: "long",
  });
}

/** "18th", from a date on the 18th. */
export function formatDayOfMonth(iso: string): string {
  const day = parseCalendarDate(iso).getDate();
  const suffixes: Record<string, string> = { one: "st", two: "nd", few: "rd" };
  const rule = new Intl.PluralRules("en", { type: "ordinal" }).select(day);
  return `${day}${suffixes[rule] ?? "th"}`;
}
