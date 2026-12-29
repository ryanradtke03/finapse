import { useMemo } from "react";
import {
  getTransactionCategoryColor,
  getTransactionCategoryLabel,
  isCustomCategory,
} from "../lib/transactionCategories";
import { useBudgets } from "./useBudgets";
import { useTransactionCategories } from "./useTransactions";

/** Categories found in the user's own transactions, for the filters. */
export function useCategoryFilterOptions() {
  const { data } = useTransactionCategories();

  return useMemo(
    () =>
      (data ?? []).map((value) => ({
        value,
        label: getTransactionCategoryLabel(value),
        color: getTransactionCategoryColor(value),
      })),
    [data],
  );
}

/**
 * The user's own custom categories, for reuse in pickers (FIN-90). Read from
 * transactions AND budgets, so a custom budget category ("Kids") is assignable
 * even before any transaction has been filed under it.
 */
export function useCustomCategoryOptions() {
  const { data: used } = useTransactionCategories();
  const { data: budgets } = useBudgets();

  return useMemo(() => {
    const values = [...(used ?? []), ...(budgets ?? []).map((b) => b.category)];
    return [...new Set(values)].filter(isCustomCategory).map((value) => ({
      value,
      label: getTransactionCategoryLabel(value),
    }));
  }, [used, budgets]);
}
