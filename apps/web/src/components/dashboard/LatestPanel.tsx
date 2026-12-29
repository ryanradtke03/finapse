import { useState } from "react";
import { Link } from "react-router-dom";
import type { TransactionFilters } from "../../api/transactions";
import { useTransactions } from "../../hooks/useTransactions";
import { TransactionDetailDialog } from "../transactions/TransactionDetailDialog";
import { TransactionRow } from "../transactions/TransactionRow";
import { EmptyState, ErrorState, ListSkeleton } from "../ui/PageState";
import { Panel } from "../ui/Panel";

const LATEST_COUNT = 6;

interface LatestPanelProps {
  filters: TransactionFilters;
  /** The Transactions page, filtered the same way. */
  viewAllHref: string;
}

export function LatestPanel({ filters, viewAllHref }: LatestPanelProps) {
  const { data, isError, refetch } = useTransactions({
    ...filters,
    limit: LATEST_COUNT,
  });
  const [selectedId, setSelectedId] = useState<string>();

  return (
    <Panel
      title="Latest"
      action={
        <Link
          to={viewAllHref}
          className="inline-flex min-h-11 items-center text-sm text-accent hover:text-accent-hover"
        >
          View all
        </Link>
      }
    >
      {data ? (
        data.transactions.length > 0 ? (
          <ul className="divide-y divide-line-soft">
            {data.transactions.map((transaction) => (
              <li key={transaction.id}>
                <TransactionRow
                  transaction={transaction}
                  onSelect={setSelectedId}
                  showDate
                />
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState title="No transactions in this time frame" />
        )
      ) : isError ? (
        <ErrorState
          title="We couldn't load your transactions"
          onRetry={() => void refetch()}
        />
      ) : (
        <ListSkeleton rows={LATEST_COUNT} />
      )}
      {selectedId && (
        <TransactionDetailDialog
          transactionId={selectedId}
          onClose={() => setSelectedId(undefined)}
        />
      )}
    </Panel>
  );
}
