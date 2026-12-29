import type { Account } from "@finapse/types";
import { useMemo } from "react";
import { useItems } from "./useItems";

/** "Everyday Checking 1111" */
function getAccountLabel(account: Account): string {
  return account.mask ? `${account.name} ${account.mask}` : account.name;
}

/** Every linked account, flattened out of its bank. */
export function useAccounts() {
  const items = useItems();

  return useMemo(() => {
    const accounts = items.data?.flatMap((item) => item.accounts) ?? [];
    return {
      accounts,
      /** For selects and filters. */
      accountOptions: accounts.map((account) => ({
        value: account.id,
        label: getAccountLabel(account),
      })),
      /** Account id to display name. */
      accountLabels: new Map(
        accounts.map((account) => [account.id, getAccountLabel(account)]),
      ),
    };
  }, [items.data]);
}
