import type { Account } from "@finapse/types";
import { Plus } from "lucide-react";
import { BankPanel } from "../components/accounts/BankPanel";
import { ConnectBankPanel } from "../components/accounts/ConnectBankPanel";
import { SandboxHint } from "../components/accounts/SandboxHint";
import { PageBody, PageHero } from "../components/layout/PageHero";
import { Button } from "../components/ui/Button";
import { ErrorState, ListSkeleton, Skeleton } from "../components/ui/PageState";
import { Panel } from "../components/ui/Panel";
import { useConnectBank } from "../hooks/useConnectBank";
import { useItems } from "../hooks/useItems";
import { formatWholeBalance, getNetWorth } from "../lib/accounts";
import { DEMO_MODE } from "../lib/config";
import { formatWholeMoney } from "../lib/format";

function getHero(accounts: Account[]) {
  const { netWorth, assets, owed } = getNetWorth(accounts);
  const inTheBank = `${formatWholeBalance(assets)} in the bank`;

  return {
    title: "Net worth",
    figure: formatWholeBalance(netWorth),
    description:
      owed > 0
        ? `${inTheBank}, minus ${formatWholeMoney(owed)} you owe.`
        : `${inTheBank}, and nothing owed.`,
  };
}

export default function Accounts() {
  const { data: items, isPending, isLoadingError, refetch } = useItems();
  const { connect, pending: connecting, error } = useConnectBank();
  const accounts = items?.flatMap((item) => item.accounts) ?? [];

  const hero = isPending
    ? {
        title: "Net worth",
        figure: <Skeleton className="h-[1em] w-[3.5em]" />,
      }
    : accounts.length > 0
      ? getHero(accounts)
      : { title: "Accounts" };

  return (
    <>
      <title>Accounts | Finapse</title>
      <PageHero
        {...hero}
        action={
          <Button
            className="max-lg:min-h-11 max-lg:px-4.5"
            disabled={connecting}
            onClick={connect}
          >
            <Plus className="size-4" />
            {connecting ? (
              "Connecting…"
            ) : (
              <span>
                Connect<span className="max-lg:sr-only"> a bank</span>
              </span>
            )}
          </Button>
        }
      >
        {error && (
          <p
            role="alert"
            className="max-w-md rounded-field bg-canvas px-4.5 py-3.5 text-center text-sm leading-relaxed text-danger"
          >
            {error}
          </p>
        )}
      </PageHero>

      <PageBody>
        {DEMO_MODE && <SandboxHint />}
        {isPending && (
          <Panel>
            <ListSkeleton rows={3} />
          </Panel>
        )}
        {isLoadingError && (
          <Panel>
            <ErrorState
              title="We couldn't load your accounts"
              onRetry={refetch}
            />
          </Panel>
        )}
        {items?.map((item) => (
          <BankPanel key={item.id} item={item} />
        ))}
        {items && (
          <ConnectBankPanel
            title={
              items.length > 0 ? "Add another bank" : "Connect your first bank"
            }
          />
        )}
      </PageBody>
    </>
  );
}
