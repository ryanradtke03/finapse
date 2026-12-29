import type { useInfiniteTransactions } from "../../hooks/useTransactions";
import { DESKTOP_QUERY, useMediaQuery } from "../../hooks/useMediaQuery";
import { Button } from "../ui/Button";
import { ErrorState, ListSkeleton } from "../ui/PageState";
import { Panel } from "../ui/Panel";
import { TransactionDayList } from "./TransactionDayList";
import { TransactionsEmpty } from "./TransactionsEmpty";
import { TransactionTable } from "./TransactionTable";

interface TransactionListProps {
  query: ReturnType<typeof useInfiniteTransactions>;
  onSelect: (id: string) => void;
  onAdd: () => void;
  hasActiveFilters: boolean;
  onClearFilters: () => void;
}

/** Every state of the list: loading, failed, empty, and pages of rows. */
export function TransactionList({
  query,
  onSelect,
  onAdd,
  hasActiveFilters,
  onClearFilters,
}: TransactionListProps) {
  const isDesktop = useMediaQuery(DESKTOP_QUERY);

  if (!query.data) {
    return (
      <Panel>
        {query.isError ? (
          <ErrorState
            title="We couldn't load your transactions"
            onRetry={() => void query.refetch()}
          />
        ) : (
          <ListSkeleton rows={8} />
        )}
      </Panel>
    );
  }

  const transactions = query.data.pages.flatMap((page) => page.transactions);

  if (transactions.length === 0) {
    return (
      <Panel>
        <TransactionsEmpty
          hasActiveFilters={hasActiveFilters}
          onClearFilters={onClearFilters}
          onAdd={onAdd}
        />
      </Panel>
    );
  }

  return (
    <>
      {/* Dimmed while rows from the previous filters are still showing. */}
      <div
        aria-busy={query.isPlaceholderData}
        className={`transition-opacity ${query.isPlaceholderData ? "opacity-50" : ""}`}
      >
        {isDesktop ? (
          <TransactionTable transactions={transactions} onSelect={onSelect} />
        ) : (
          <TransactionDayList
            transactions={transactions}
            hasMore={query.hasNextPage}
            onSelect={onSelect}
          />
        )}
      </div>

      {query.hasNextPage && (
        <div className="flex flex-col items-center gap-3 p-3">
          {query.isFetchNextPageError && (
            <p role="alert" className="text-sm text-danger">
              We couldn't load more. Try again.
            </p>
          )}
          <Button
            variant="secondary"
            disabled={query.isFetchingNextPage}
            onClick={() => void query.fetchNextPage()}
          >
            {query.isFetchingNextPage ? "Loading…" : "Load more"}
          </Button>
        </div>
      )}
    </>
  );
}
