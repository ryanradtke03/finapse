import { Plus } from "lucide-react";
import { useState } from "react";
import { TransactionFilterBar } from "../components/filters/TransactionFilterBar";
import { PageBody, PageHero } from "../components/layout/PageHero";
import { TransactionCreateDialog } from "../components/transactions/TransactionCreateDialog";
import { TransactionDetailDialog } from "../components/transactions/TransactionDetailDialog";
import { TransactionList } from "../components/transactions/TransactionList";
import { TransactionSearch } from "../components/transactions/TransactionSearch";
import { Button } from "../components/ui/Button";
import { Skeleton } from "../components/ui/PageState";
import { useTransactionFilters } from "../hooks/useTransactionFilters";
import { useInfiniteTransactions } from "../hooks/useTransactions";
import { describeTotals } from "../lib/transactions";

export default function Transactions() {
  const { queryFilters, ...filterState } = useTransactionFilters();
  const { filters, setFilters, clearFilters, hasActiveFilters } = filterState;
  const query = useInfiniteTransactions(queryFilters);
  const [selectedId, setSelectedId] = useState<string>();
  const [adding, setAdding] = useState(false);

  // Totals cover the whole filtered set and repeat on every page.
  const totals = query.data?.pages[0];

  return (
    <>
      <title>Transactions | Finapse</title>
      <PageHero
        title="Transactions"
        description={
          totals ? (
            <span role="status">
              {describeTotals(totals.totalCount, totals.totalAmount)}
            </span>
          ) : (
            query.isPending && <Skeleton className="my-1 h-5 w-72" />
          )
        }
        action={
          <Button aria-label="Add transaction" onClick={() => setAdding(true)}>
            <Plus aria-hidden="true" className="size-4" />
            <span>
              Add<span className="max-xl:hidden"> transaction</span>
            </span>
          </Button>
        }
      >
        <TransactionSearch
          value={filters.search ?? ""}
          onSearch={(search) => setFilters({ search })}
        />
        <TransactionFilterBar {...filterState} includeAllTime />
      </PageHero>

      <PageBody>
        <TransactionList
          query={query}
          onSelect={setSelectedId}
          onAdd={() => setAdding(true)}
          hasActiveFilters={hasActiveFilters}
          onClearFilters={clearFilters}
        />
      </PageBody>

      {selectedId && (
        <TransactionDetailDialog
          transactionId={selectedId}
          onClose={() => setSelectedId(undefined)}
        />
      )}
      {adding && <TransactionCreateDialog onClose={() => setAdding(false)} />}
    </>
  );
}
