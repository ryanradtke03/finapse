// ─── Enums ────────────────────────────────────────────────────────────────────

export type PlaidItemStatus = "ACTIVE" | "NEEDS_REAUTH" | "DISCONNECTED";

export type RecurringFrequency = "WEEKLY" | "BIWEEKLY" | "MONTHLY" | "ANNUALLY";

export type TransactionSource = "PLAID" | "MANUAL";

// How the user signed up / authenticates.
export type AuthProvider = "google" | "password";

// ─── Categories ───────────────────────────────────────────────────────────────

/** Finapse's own spending categories. Plaid's are mapped to these by the API. */
export type MainCategory =
  | "INCOME"
  | "HOUSING"
  | "BILLS"
  | "GROCERIES"
  | "DINING"
  | "TRANSPORTATION"
  | "SHOPPING"
  | "ENTERTAINMENT"
  | "HEALTH"
  | "PERSONAL_CARE"
  | "TRAVEL"
  | "DEBT_AND_FEES"
  | "TRANSFERS"
  | "OTHER";

/** Always "<main category>_<name>", so the main one can be read off the front. */
export type Subcategory =
  | "HOUSING_RENT"
  | "HOUSING_MORTGAGE"
  | "HOUSING_HOME"
  | "BILLS_POWER_AND_WATER"
  | "BILLS_INTERNET_AND_PHONE"
  | "BILLS_INSURANCE"
  | "TRANSPORTATION_GAS"
  | "TRANSPORTATION_TRANSIT"
  | "TRANSPORTATION_PARKING_AND_TOLLS"
  | "TRANSPORTATION_CAR_REPAIRS"
  | "HEALTH_MEDICAL"
  | "HEALTH_PHARMACY"
  | "HEALTH_GYM"
  | "DEBT_AND_FEES_LOANS"
  | "DEBT_AND_FEES_BANK_FEES"
  | "DEBT_AND_FEES_TAXES";

export type Category = MainCategory | Subcategory;

/** Made by a user before the list was fixed. Kept, but no new ones are added. */
export type CustomCategory = `CUSTOM_${string}`;

export type CategoryValue = Category | CustomCategory;

// ─── Domain Types ─────────────────────────────────────────────────────────────

export interface User {
  id: string;
  email: string;
  fullName: string;
  createdAt: string;
  // false for Google-only accounts (empty passwordHash server-side) — drives
  // the Settings page's "Signed in with Google" badge and disables the
  // change-password form.
  hasPassword: boolean;
  // Whether the user has confirmed their email. Drives the "verify your email"
  // banner and gates bank connections.
  emailVerified: boolean;
  // How the account signs in — "google" (OAuth, no password) or "password".
  // Drives the Settings "Signed in with Google" badge and the change-password
  // form.
  provider: AuthProvider;
}

export interface PlaidItem {
  id: string;
  itemId: string;
  institutionId: string | null;
  institutionName: string | null;
  /** Base64 PNG logo from Plaid, when available. */
  institutionLogo?: string | null;
  status: PlaidItemStatus;
  updatedAt: string;
  accounts: Account[];
}

export interface Account {
  id: string;
  plaidAccountId: string;
  name: string;
  officialName: string | null;
  mask: string | null;
  type: string;
  subtype: string | null;
  balanceCurrent: string | null;
  balanceAvailable: string | null;
  isoCurrencyCode: string | null;
}

export interface Transaction {
  id: string;
  plaidTransactionId: string;
  accountId: string;
  amount: string;
  isoCurrencyCode: string | null;
  date: string;
  name: string;
  merchantName: string | null;
  category: string[];
  personalFinanceCategory: string | null;
  personalFinanceCategoryDetail: string | null;
  userCategory: CategoryValue | null;
  /** What to show and group by: the user's choice, else the bank's, mapped. */
  effectiveCategory: CategoryValue;
  categorySource: string | null;
  notes: string | null;
  tags: string[];
  source: TransactionSource;
  paymentChannel: string | null;
  merchantEntityId: string | null;
  location: string | null;
  pending: boolean;
  /** Looks like a subscription. A tag on top of the category, not one itself. */
  isRecurring: boolean;
  recurringFrequency: RecurringFrequency | null;
}

export interface Budget {
  id: string;
  category: CategoryValue;
  limitAmount: string;
  periodStart: string;
}

/** One main category that is well above or below its usual. */
export interface CategoryTrend {
  category: CategoryValue;
  /** Spent in the period. */
  current: number;
  /** Median of the same stretch of earlier months. */
  usual: number;
}

/** A calendar month against the user's usual spending. */
export interface SpendingTrends {
  /** YYYY-MM-DD, both inclusive. Ends today while the month is running. */
  period: { startDate: string; endDate: string };
  /** The first days of a month look back at the one before, in full. */
  isFullMonth: boolean;
  hasEnoughHistory: boolean;
  /** When there will be enough. Null when that isn't known yet. */
  startsOn: string | null;
  /** Biggest change first. Empty when nothing stands out. */
  changes: CategoryTrend[];
}

// ─── API Response Shapes ──────────────────────────────────────────────────────

export interface AuthResponse {
  user: User;
}

export interface MeResponse {
  user: User;
}
