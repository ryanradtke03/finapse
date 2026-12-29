import {
  ArrowLeftRight,
  CreditCard,
  LayoutGrid,
  Menu,
  PiggyBank,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  to: string;
  label: string;
  /** Shorter label for the phone tab bar, when the full one won't fit. */
  tabLabel?: string;
  icon: LucideIcon;
}

export const NAV_ITEMS: NavItem[] = [
  {
    to: "/dashboard",
    label: "Dashboard",
    tabLabel: "Home",
    icon: LayoutGrid,
  },
  {
    to: "/transactions",
    label: "Transactions",
    tabLabel: "Activity",
    icon: ArrowLeftRight,
  },
  { to: "/budgets", label: "Budgets", icon: PiggyBank },
  { to: "/accounts", label: "Accounts", icon: CreditCard },
];

/** Phones only: the sidebar already has room for what lives on this page. */
export const MORE_ITEM: NavItem = { to: "/more", label: "More", icon: Menu };

/** Planned features, listed in the sidebar and on the More page. */
export const COMING_SOON = [
  "Categorize",
  "Subscriptions",
  "Savings",
  "Forecasting",
  "AI Insights",
  "Reports",
  "Calculators",
  "Investments",
];
