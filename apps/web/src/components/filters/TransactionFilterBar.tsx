import type { useTransactionFilters } from "../../hooks/useTransactionFilters";
import { Button } from "../ui/Button";
import { AccountFilter } from "./AccountFilter";
import { CategoryFilter } from "./CategoryFilter";
import { DateRangeFilter } from "./DateRangeFilter";

type TransactionFilterBarProps = Pick<
  ReturnType<typeof useTransactionFilters>,
  "filters" | "setFilters" | "clearFilters" | "hasActiveFilters"
> & {
  /** Offer "All time" as a time frame. */
  includeAllTime?: boolean;
};

/** Time frame, accounts and categories. Shared by Dashboard and Transactions. */
export function TransactionFilterBar({
  filters,
  setFilters,
  clearFilters,
  hasActiveFilters,
  includeAllTime,
}: TransactionFilterBarProps) {
  return (
    <div className="flex w-full flex-col items-center gap-2 md:flex-row md:flex-wrap md:justify-center">
      <div className="flex w-full gap-2 md:contents">
        <DateRangeFilter
          value={{
            range: filters.range,
            startDate: filters.startDate,
            endDate: filters.endDate,
          }}
          onChange={({ range, startDate, endDate }) =>
            setFilters({ range, startDate, endDate })
          }
          includeAllTime={includeAllTime}
        />
        <AccountFilter
          values={filters.accountId ?? []}
          onChange={(accountId) => setFilters({ accountId })}
        />
        <CategoryFilter
          values={filters.category ?? []}
          onChange={(category) => setFilters({ category })}
          subscriptionsOnly={filters.subscriptions === "true"}
          onSubscriptionsOnlyChange={(only) =>
            setFilters({ subscriptions: only ? "true" : null })
          }
        />
      </div>
      {hasActiveFilters && (
        <Button variant="ghost" size="sm" onClick={clearFilters}>
          Clear filters
        </Button>
      )}
    </div>
  );
}
