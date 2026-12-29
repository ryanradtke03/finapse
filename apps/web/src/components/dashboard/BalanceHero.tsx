import type { ReactNode } from "react";
import { useAccounts } from "../../hooks/useAccounts";
import { useItems } from "../../hooks/useItems";
import { formatBalance } from "../../lib/format";
import { PageHero } from "../layout/PageHero";
import { Button } from "../ui/Button";
import { Skeleton } from "../ui/PageState";
import { describeBalance, getTotalBalance } from "./balance";

interface BalanceHeroProps {
  /** Accounts to count. All of them when empty. */
  accountIds?: string[];
  /** Filters. */
  children: ReactNode;
}

export function BalanceHero({ accountIds = [], children }: BalanceHeroProps) {
  const items = useItems();
  const { accounts, accountLabels } = useAccounts();

  if (!items.data) {
    return items.isError ? (
      <PageHero
        title="Dashboard"
        description="We couldn't load your balance."
        action={
          <Button
            variant="secondary"
            size="sm"
            onClick={() => void items.refetch()}
          >
            Try again
          </Button>
        }
      >
        {children}
      </PageHero>
    ) : (
      <PageHero
        title="Total balance"
        figure={<Skeleton className="h-[1em] w-[4.5em]" />}
        description={<Skeleton className="h-[1.6em] w-72 max-w-full" />}
      >
        {children}
      </PageHero>
    );
  }

  const counted = accountIds.length
    ? accounts.filter((account) => accountIds.includes(account.id))
    : accounts;
  const total = getTotalBalance(counted);

  return (
    <PageHero
      title="Total balance"
      figure={
        <span className={total < 0 ? "text-danger" : undefined}>
          {formatBalance(total)}
        </span>
      }
      description={describeBalance(counted, accountLabels)}
    >
      {children}
    </PageHero>
  );
}
