import type { UsageTone } from "../../lib/budgets";

export const USAGE_TEXT: Record<UsageTone, string> = {
  normal: "text-ink",
  warning: "text-warning",
  danger: "text-danger",
};

export const USAGE_BAR: Record<UsageTone, string> = {
  normal: "var(--color-accent)",
  warning: "var(--color-warning)",
  danger: "var(--color-danger)",
};
