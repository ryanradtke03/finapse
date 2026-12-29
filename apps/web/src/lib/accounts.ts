import type { Account, PlaidItem } from "@finapse/types";
import { ApiError } from "../api/client";
import { formatWholeMoney } from "./format";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** Cards and loans report what is owed as a positive balance. */
function isLiability(account: Account): boolean {
  return ["credit", "loan"].includes(account.type.toLowerCase());
}

/** What an account adds to net worth: money owed is negative. */
export function getSignedBalance(account: Account): number | null {
  if (account.balanceCurrent === null) return null;
  const balance = Number(account.balanceCurrent);
  return isLiability(account) ? -balance : balance;
}

/** "Credit card 3333" */
export function getAccountKind(account: Account): string {
  const kind = account.subtype ?? account.type;
  const label = kind.charAt(0).toUpperCase() + kind.slice(1);
  return account.mask ? `${label} ${account.mask}` : label;
}

export function getNetWorth(accounts: Account[]) {
  const sum = (group: Account[]) =>
    group.reduce((total, a) => total + (getSignedBalance(a) ?? 0), 0);

  const assets = sum(accounts.filter((a) => !isLiability(a)));
  const owed = -sum(accounts.filter(isLiability));
  return { netWorth: assets - owed, assets, owed };
}

/** "-$1,235" below zero, "$1,235" otherwise. */
export function formatWholeBalance(value: number): string {
  return `${value < 0 ? "-" : ""}${formatWholeMoney(value)}`;
}

/** "Updated 5 minutes ago", or what is stopping the bank from updating. */
export function describeLastSync(item: PlaidItem, now = Date.now()): string {
  if (item.status === "NEEDS_REAUTH") return "Reconnect to keep it up to date";
  if (item.status === "DISCONNECTED") return "Disconnected";

  const elapsed = now - new Date(item.updatedAt).getTime();
  if (elapsed < MINUTE) return "Updated just now";

  const ago = new Intl.RelativeTimeFormat("en");
  if (elapsed < HOUR) {
    return `Updated ${ago.format(-Math.floor(elapsed / MINUTE), "minute")}`;
  }
  if (elapsed < DAY) {
    return `Updated ${ago.format(-Math.floor(elapsed / HOUR), "hour")}`;
  }
  return `Updated ${ago.format(-Math.floor(elapsed / DAY), "day")}`;
}

/**
 * Errors from bank actions are mostly Plaid's own ("Request failed with status
 * code 400"), so only the ones the API words for people are shown as is: 403,
 * to verify your email, and 409, when a bank is already linked or needs a new
 * sign-in.
 */
export function getBankErrorMessage(error: unknown, fallback: string): string {
  const isReadable =
    error instanceof ApiError && (error.status === 403 || error.status === 409);
  return isReadable ? error.message : fallback;
}
