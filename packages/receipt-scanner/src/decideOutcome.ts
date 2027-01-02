import { toCents } from "./toCents";

// What the AI reads from one photo. Prices are text, and null means it
// isn't printed or can't be read.
export type Receipt = {
  merchant: string | null;
  date: string | null;
  items: { printed: string; name: string; price: string | null }[];
  details: { printed: string; price: string | null }[]; // saved, never added up
  subtotal: string | null;
  discountsAfterSubtotal: string[]; // "0.87" means 0.87 was taken off
  tax: string | null;
  tip: string | null;
  total: string | null;
};

export type Outcome =
  | { outcome: "scanned"; receipt: Receipt; needsReview: boolean }
  | { outcome: "rejected"; reason: string };

// True when something couldn't be read, or the numbers don't add up.
export function needsReview(receipt: Receipt): boolean {
  const { merchant, date, subtotal, tax, tip, total } = receipt;
  if (merchant === null || date === null) return true;

  // Adds up prices. An unreadable one turns the whole sum into NaN, which
  // never equals anything, so the checks below ask for a review.
  const sum = (prices: (string | null)[]) =>
    prices.reduce((cents, price) => cents + (toCents(price ?? "") ?? NaN), 0);

  const items = sum(receipt.items.map((item) => item.price));
  if (subtotal !== null && items !== sum([subtotal])) return true;

  const expected =
    items -
    sum(receipt.discountsAfterSubtotal) +
    sum([tax ?? "0.00", tip ?? "0.00"]);
  return expected !== sum([total]);
}

export function decideOutcome(receipt: Receipt): Outcome {
  if (receipt.total === null || toCents(receipt.total) === null) {
    return {
      outcome: "rejected",
      reason: "No total could be read, so a new photo is needed",
    };
  }
  return { outcome: "scanned", receipt, needsReview: needsReview(receipt) };
}
