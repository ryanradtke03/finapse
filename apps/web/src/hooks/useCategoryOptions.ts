import { useMemo } from "react";
import { CATEGORY_TREE, isCustomCategory } from "../lib/categories";
import { useBudgets } from "./useBudgets";
import { useTransactionCategories } from "./useTransactions";

/**
 * Categories found in the user's own transactions, for the filters: main ones
 * with the subcategories in use, then any custom ones.
 */
export function useCategoryFilterTree() {
  const { data } = useTransactionCategories();

  return useMemo(() => {
    const used = new Set(data ?? []);
    const groups = CATEGORY_TREE.map(({ main, subcategories }) => ({
      main: main as string,
      subcategories: subcategories.filter((value) => used.has(value)),
    })).filter(
      ({ main, subcategories }) => used.has(main) || subcategories.length > 0,
    );
    const custom = [...used].filter(isCustomCategory);
    return [...groups, ...custom.map((main) => ({ main, subcategories: [] }))];
  }, [data]);
}

/**
 * The user's own custom categories, for reuse in pickers (FIN-90). Read from
 * transactions AND budgets, so a custom budget category ("Kids") is assignable
 * even before any transaction has been filed under it.
 */
export function useCustomCategories(): string[] {
  const { data: used } = useTransactionCategories();
  const { data: budgets } = useBudgets();

  return useMemo(() => {
    const values = [...(used ?? []), ...(budgets ?? []).map((b) => b.category)];
    return [...new Set(values)].filter(isCustomCategory);
  }, [used, budgets]);
}
