import { Clock, CreditCard, type LucideIcon } from "lucide-react";
import type { BadgeTone } from "./IconBadge";

// Figures for the public pages, taken from the seeded demo account. They are
// fixed, so the site needs no API call and always matches its own copy.

interface SampleAccount {
  name: string;
  balance: number;
  icon: LucideIcon;
  tone: BadgeTone;
}

export const SAMPLE_ACCOUNTS: SampleAccount[] = [
  { name: "Checking", balance: 8452, icon: CreditCard, tone: "green" },
  { name: "Savings", balance: 12680, icon: Clock, tone: "teal" },
  { name: "Rewards Card", balance: -1241, icon: CreditCard, tone: "red" },
];

export const SAMPLE_BUDGETS = [
  { name: "Rent & Utilities", spent: 1841, limit: 2050, nearLimit: true },
  { name: "Transportation", spent: 203, limit: 275, nearLimit: false },
];

export const SAMPLE_TRANSACTIONS = [
  {
    merchant: "Chick-fil-A",
    category: "FOOD_AND_DRINK_FAST_FOOD",
    date: "Dec 28",
    amount: 9,
  },
  {
    merchant: "Chipotle",
    category: "FOOD_AND_DRINK_RESTAURANT",
    date: "Dec 28",
    amount: 44.53,
  },
  {
    merchant: "Trader Joe's",
    category: "FOOD_AND_DRINK_GROCERIES",
    date: "Dec 28",
    amount: 73.5,
  },
  {
    merchant: "Peet's Coffee",
    category: "FOOD_AND_DRINK_COFFEE",
    date: "Dec 26",
    amount: 4.87,
  },
];

// Running totals by day: [last 30 days, 30 days before].
const DAILY_TOTALS = [
  [55, 97],
  [1961, 1868],
  [1987, 1903],
  [2113, 2155],
  [2163, 2200],
  [2200, 2216],
  [2313, 2297],
  [2379, 2297],
  [2475, 2487],
  [2487, 2533],
  [2487, 2539],
  [2487, 2591],
  [2695, 2725],
  [2711, 2783],
  [2768, 2828],
  [2768, 2947],
  [2809, 3035],
  [2880, 3035],
  [2949, 3127],
  [3000, 3247],
  [3007, 3336],
  [3061, 3356],
  [3071, 3412],
  [3183, 3552],
  [3183, 3559],
  [3227, 3661],
  [3292, 3667],
  [3319, 3703],
  [3445, 3783],
  [3445, 3783],
];

const FIRST_DAY = Date.UTC(2026, 10, 30);
const DAY_MS = 24 * 60 * 60 * 1000;

export const SAMPLE_SPENDING = DAILY_TOTALS.map(([current, previous], day) => ({
  date: new Date(FIRST_DAY + day * DAY_MS).toISOString().slice(0, 10),
  current,
  previous,
}));

export const SAMPLE_SPENDING_TOTAL =
  SAMPLE_SPENDING[SAMPLE_SPENDING.length - 1].current;
