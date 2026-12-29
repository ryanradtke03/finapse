import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  copyBudgets,
  createBudget,
  deleteBudget,
  getBudgets,
  updateBudget,
  type BudgetInput,
} from "../api/budgets";

// periodStart (YYYY-MM-01) scopes to a single month; omit for all budgets.
export function useBudgets(periodStart?: string) {
  return useQuery({
    queryKey: ["budgets", periodStart ?? null],
    queryFn: () => getBudgets(periodStart),
    placeholderData: (prev) => prev,
  });
}

function invalidateBudgetQueries(
  queryClient: ReturnType<typeof useQueryClient>,
) {
  return queryClient.invalidateQueries({ queryKey: ["budgets"] });
}

export function useCreateBudget() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: BudgetInput) => createBudget(data),
    onSuccess: () => invalidateBudgetQueries(queryClient),
  });
}

export function useUpdateBudget() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<BudgetInput> }) =>
      updateBudget(id, data),
    onSuccess: () => invalidateBudgetQueries(queryClient),
  });
}

export function useDeleteBudget() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteBudget(id),
    onSuccess: () => invalidateBudgetQueries(queryClient),
  });
}

export function useCopyBudgets() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ from, to }: { from: string; to: string }) =>
      copyBudgets(from, to),
    onSuccess: () => invalidateBudgetQueries(queryClient),
  });
}
