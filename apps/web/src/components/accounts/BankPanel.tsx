import type { PlaidItem } from "@finapse/types";
import { useState } from "react";
import {
  useBackfillBank,
  useRemoveBank,
  useSyncBank,
} from "../../hooks/useBankActions";
import { useConnectBank } from "../../hooks/useConnectBank";
import { describeLastSync, getBankErrorMessage } from "../../lib/accounts";
import { Button } from "../ui/Button";
import { ConfirmDialog } from "../ui/ConfirmDialog";
import { Menu, type MenuAction } from "../ui/Menu";
import { Panel } from "../ui/Panel";
import { AccountRow } from "./AccountRow";
import { BankLogo } from "./BankLogo";

export function BankPanel({ item }: { item: PlaidItem }) {
  const name = item.institutionName ?? "Unknown bank";
  const isActive = item.status === "ACTIVE";
  // Without an institution id, Plaid would connect a new bank instead.
  const canUpdate = item.institutionId !== null;

  const sync = useSyncBank();
  const backfill = useBackfillBank();
  const remove = useRemoveBank();
  const link = useConnectBank(item.institutionId ?? undefined);
  const [confirming, setConfirming] = useState<"backfill" | "remove" | null>(
    null,
  );

  const syncError =
    sync.error &&
    getBankErrorMessage(
      sync.error,
      `We couldn't update ${name}. Your saved balances are still here. Please try again in a few minutes.`,
    );
  const error = link.error || syncError;

  const actions: MenuAction[] = [
    ...(isActive && canUpdate
      ? [
          {
            label: "Add accounts",
            onSelect: link.connect,
            disabled: link.pending,
          },
        ]
      : []),
    ...(isActive
      ? [
          {
            label: "Refresh full history",
            onSelect: () => setConfirming("backfill"),
            disabled: sync.isPending,
          },
        ]
      : []),
    {
      label: "Remove bank",
      tone: "danger",
      onSelect: () => setConfirming("remove"),
    },
  ];

  return (
    <Panel>
      <div className="flex flex-wrap items-center gap-3.5 pb-4.5 md:pb-7">
        <BankLogo name={name} logo={item.institutionLogo} />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h2 className="font-heading text-[19px] break-words md:text-[26px]">
            {name}
          </h2>
          <p className={`text-sm ${isActive ? "text-muted" : "text-warning"}`}>
            {describeLastSync(item)}
          </p>
        </div>
        <div className="flex gap-2 max-sm:has-[>button]:w-full">
          {isActive && (
            <Button
              variant="secondary"
              size="sm"
              className="flex-1"
              disabled={sync.isPending}
              onClick={() => sync.mutate(item.id)}
            >
              {sync.isPending ? "Syncing…" : "Sync now"}
            </Button>
          )}
          {item.status === "NEEDS_REAUTH" && canUpdate && (
            <Button
              size="sm"
              className="flex-1"
              disabled={link.pending}
              onClick={link.connect}
            >
              {link.pending ? "Connecting…" : "Reconnect"}
            </Button>
          )}
          <Menu label={`More actions for ${name}`} actions={actions} />
        </div>
      </div>

      {error && (
        <p
          role="alert"
          className="mb-4.5 rounded-field bg-danger-soft px-4.5 py-3.5 text-sm leading-relaxed text-danger md:mb-7"
        >
          {error}
        </p>
      )}

      <ul>
        {item.accounts.map((account) => (
          <AccountRow key={account.id} account={account} />
        ))}
      </ul>

      {confirming === "backfill" && (
        <ConfirmDialog
          title="Refresh full history?"
          description={`This downloads every transaction from ${name} again, to fill in details that older ones are missing. It can take a minute.`}
          confirmLabel="Refresh history"
          pendingLabel="Refreshing…"
          confirmVariant="primary"
          onConfirm={() =>
            backfill.mutateAsync(item.id).catch((err) => {
              throw new Error(
                getBankErrorMessage(
                  err,
                  `We couldn't refresh ${name}. Please try again in a few minutes.`,
                ),
              );
            })
          }
          onClose={() => setConfirming(null)}
        />
      )}
      {confirming === "remove" && (
        <ConfirmDialog
          title={`Remove ${name}?`}
          description="This deletes its accounts and all their transactions from Finapse. Your accounts at the bank aren't affected."
          confirmLabel="Remove bank"
          pendingLabel="Removing…"
          onConfirm={() => remove.mutateAsync(item.id)}
          onClose={() => setConfirming(null)}
        />
      )}
    </Panel>
  );
}
