import { BalanceHero } from "../components/dashboard/BalanceHero";
import { CategoryPanel } from "../components/dashboard/CategoryPanel";
import { LatestPanel } from "../components/dashboard/LatestPanel";
import { NoAccounts } from "../components/dashboard/NoAccounts";
import { SpendingPanel } from "../components/dashboard/SpendingPanel";
import { StatGrid } from "../components/dashboard/StatGrid";
import { useSpendingReport } from "../components/dashboard/useSpendingReport";
import { TransactionFilterBar } from "../components/filters/TransactionFilterBar";
import { PageBody } from "../components/layout/PageHero";
import { ErrorState } from "../components/ui/PageState";
import { Panel } from "../components/ui/Panel";
import { useItems } from "../hooks/useItems";
import {
  useTransactionFilters,
  type TransactionFilterValues,
} from "../hooks/useTransactionFilters";

function getTransactionsHref(filters: TransactionFilterValues): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    for (const item of [value].flat()) {
      if (item) params.append(key, item);
    }
  }
  return `/transactions?${params}`;
}

export default function Dashboard() {
  const filterState = useTransactionFilters("30d");
  const { filters, queryFilters, setFilters } = filterState;
  const items = useItems();
  const { report, byCategory, isError, refetch } =
    useSpendingReport(queryFilters);

  // Drill-downs push history so the browser's Back button steps out of them.
  function selectDay(date: string) {
    setFilters(
      { range: null, startDate: date, endDate: date },
      { history: "push" },
    );
  }

  function selectCategories(category: string[]) {
    setFilters({ category }, { history: "push" });
  }

  const hasNoAccounts = items.data?.every((item) => item.accounts.length === 0);

  return (
    <>
      <title>Dashboard | Finapse</title>
      {hasNoAccounts ? (
        <NoAccounts />
      ) : (
        <>
          <BalanceHero accountIds={filters.accountId}>
            <TransactionFilterBar {...filterState} />
          </BalanceHero>
          <PageBody>
            {isError ? (
              <Panel>
                <ErrorState
                  title="We couldn't load your spending"
                  onRetry={refetch}
                />
              </Panel>
            ) : (
              <>
                <StatGrid report={report} />
                <SpendingPanel
                  report={report}
                  range={filters.range}
                  onSelectDay={selectDay}
                />
              </>
            )}
            <div
              className={`grid gap-3 md:gap-4 ${isError ? "" : "xl:grid-cols-2"}`}
            >
              {!isError && (
                <CategoryPanel
                  byCategory={byCategory}
                  selected={filters.category}
                  onSelect={selectCategories}
                />
              )}
              <LatestPanel
                filters={queryFilters}
                viewAllHref={getTransactionsHref(filters)}
              />
            </div>
          </PageBody>
        </>
      )}
    </>
  );
}
