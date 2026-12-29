import type { Account } from "@finapse/types";
import { useState } from "react";
import { useRemoveAccount } from "../../hooks/useBankActions";
import { getAccountKind, getSignedBalance } from "../../lib/accounts";
import { formatBalance } from "../../lib/format";
import { ConfirmDialog } from "../ui/ConfirmDialog";
import { Menu } from "../ui/Menu";

export function AccountRow({ account }: { account: Account }) {
  const removeAccount = useRemoveAccount();
  const [confirming, setConfirming] = useState(false);
  const balance = getSignedBalance(account);

  return (
    <li className="flex min-h-20 items-center gap-3 border-t border-line-soft py-3">
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="text-[15px] font-medium break-words md:text-[17px]">
          {account.name}
        </span>
        <span className="text-sm text-muted">{getAccountKind(account)}</span>
      </div>
      {balance === null ? (
        <span className="text-sm text-muted">No balance</span>
      ) : (
        <span
          className={`text-[15px] font-medium md:text-lg ${balance < 0 ? "text-danger" : "text-ink"}`}
        >
          {formatBalance(balance)}
        </span>
      )}
      <div className="-mr-3">
        <Menu
          label={`More actions for ${account.name}`}
          actions={[
            {
              label: "Remove account",
              tone: "danger",
              onSelect: () => setConfirming(true),
            },
          ]}
        />
      </div>
      {confirming && (
        <ConfirmDialog
          title={`Remove ${account.name}?`}
          description="This deletes the account and its transactions from Finapse. Your account at the bank isn't affected."
          confirmLabel="Remove account"
          pendingLabel="Removing…"
          onConfirm={() => removeAccount.mutateAsync(account.id)}
          onClose={() => setConfirming(false)}
        />
      )}
    </li>
  );
}
