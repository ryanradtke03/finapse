import {
  useMutation,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import {
  backfillTransactions,
  deleteAccount,
  deleteItem,
  syncTransactions,
} from "../api/plaid";
import { invalidateTransactionQueries } from "./useTransactions";

/** Every bank change can also add, update or remove transactions. */
export function invalidateBankQueries(queryClient: QueryClient) {
  invalidateTransactionQueries(queryClient);
  return queryClient.invalidateQueries({ queryKey: ["items"] });
}

function useBankMutation<T>(mutationFn: (id: string) => Promise<T>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    // Also after a failure, which can mean the bank now needs reconnecting.
    onSettled: () => invalidateBankQueries(queryClient),
  });
}

export const useSyncBank = () => useBankMutation(syncTransactions);
export const useBackfillBank = () => useBankMutation(backfillTransactions);
export const useRemoveBank = () => useBankMutation(deleteItem);
export const useRemoveAccount = () => useBankMutation(deleteAccount);
