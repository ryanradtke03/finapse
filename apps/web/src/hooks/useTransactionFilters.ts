import { useCallback, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import type { TransactionFilters } from "../api/transactions";
import { presetRange } from "../lib/dateRanges";

/** Filter state as it appears in the URL. */
export interface TransactionFilterValues {
  accountId?: string[];
  category?: string[];
  /** "true" keeps only transactions tagged as subscriptions. */
  subscriptions?: string;
  search?: string;
  startDate?: string;
  endDate?: string;
  /** Time-frame preset key (e.g. "30d"); resolved to dates for queries. */
  range?: string;
}

/** Updates accept `undefined`/`null` to clear a filter from the URL. */
export type TransactionFilterUpdates = {
  [K in keyof TransactionFilterValues]?: TransactionFilterValues[K] | null;
};

/** The Transactions page with these filters applied. */
export function getTransactionsHref(filters: TransactionFilterValues): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    for (const item of [value].flat()) {
      if (item) params.append(key, item);
    }
  }
  return `/transactions?${params}`;
}

const SINGLE_KEYS = [
  "search",
  "startDate",
  "endDate",
  "range",
  "subscriptions",
] as const;
const MULTI_KEYS = ["accountId", "category"] as const;

/**
 * Transaction filters, mirrored to the URL query string so filtered views are
 * bookmarkable and the browser back/forward buttons work.
 *
 * `defaultRange` applies when the URL names no dates (the Dashboard shows the
 * last 30 days; Transactions shows everything).
 */
export function useTransactionFilters(defaultRange?: string) {
  const [searchParams, setSearchParams] = useSearchParams();

  const filters = useMemo<TransactionFilterValues>(() => {
    const next: TransactionFilterValues = {};
    for (const key of SINGLE_KEYS) {
      const value = searchParams.get(key);
      if (value) next[key] = value;
    }
    for (const key of MULTI_KEYS) {
      const values = searchParams.getAll(key).filter(Boolean);
      if (values.length > 0) next[key] = values;
    }
    if (!next.range && !next.startDate && !next.endDate && defaultRange) {
      next.range = defaultRange;
    }
    return next;
  }, [searchParams, defaultRange]);

  // What the API understands: concrete dates instead of a preset.
  const queryFilters = useMemo<TransactionFilters>(() => {
    const { range, ...rest } = filters;
    return range ? { ...rest, ...presetRange(range) } : rest;
  }, [filters]);

  const setFilters = useCallback(
    (
      updates: TransactionFilterUpdates,
      opts?: { history?: "push" | "replace" },
    ) => {
      setSearchParams(
        (prev) => {
          const params = new URLSearchParams(prev);
          for (const [key, value] of Object.entries(updates)) {
            // Rewrite the key from scratch so empty/null values are dropped.
            params.delete(key);
            for (const item of [value].flat()) {
              if (item) params.append(key, item);
            }
          }
          return params;
        },
        // Default: replace history so a filter tweak (or search keystroke)
        // doesn't stack an entry. Discrete drill-downs (clicking a chart day or
        // category) pass history: "push" so the browser Back button steps out
        // of them one at a time.
        { replace: opts?.history !== "push" },
      );
    },
    [setSearchParams],
  );

  const clearFilters = useCallback(() => {
    setFilters(
      Object.fromEntries(
        [...SINGLE_KEYS, ...MULTI_KEYS].map((key) => [key, null]),
      ),
    );
  }, [setFilters]);

  const hasActiveFilters = Boolean(
    filters.search ||
    filters.startDate ||
    filters.endDate ||
    filters.accountId ||
    filters.category ||
    filters.subscriptions ||
    filters.range !== defaultRange,
  );

  return { filters, queryFilters, setFilters, clearFilters, hasActiveFilters };
}
