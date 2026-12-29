import { useMemo } from "react";
import type { TransactionFilters } from "../../api/transactions";
import { useTransactionSummary } from "../../hooks/useTransactions";
import { todayISO } from "../../lib/dateRanges";
import {
  buildSpendingReport,
  previousPeriod,
  resolvePeriod,
} from "../../lib/spending";

/** Spending for the filtered period, compared with the period before it. */
export function useSpendingReport(filters: TransactionFilters) {
  const today = todayISO();
  const { startDate, endDate } = resolvePeriod(filters, today);
  const before = startDate ? previousPeriod({ startDate, endDate }) : undefined;

  const current = useTransactionSummary(filters);
  // With nothing to compare against, this repeats the query above, which
  // React Query serves from the same cache entry.
  const previous = useTransactionSummary({ ...filters, ...before });

  const beforeStart = before?.startDate;
  const beforeEnd = before?.endDate;
  // Figures kept on screen from the last filter don't belong to these dates.
  const isStale = current.isPlaceholderData || previous.isPlaceholderData;
  const isReady = !isStale && !previous.isPending;

  const report = useMemo(() => {
    if (!isReady || !current.data) return undefined;
    return buildSpendingReport({
      period: { startDate, endDate },
      today,
      current: current.data,
      previous:
        beforeStart && beforeEnd && previous.data
          ? {
              period: { startDate: beforeStart, endDate: beforeEnd },
              summary: previous.data,
            }
          : undefined,
    });
  }, [
    isReady,
    current.data,
    previous.data,
    startDate,
    endDate,
    beforeStart,
    beforeEnd,
    today,
  ]);

  return {
    report,
    byCategory: current.data?.byCategory,
    isError: current.isError && !current.data,
    refetch: () => {
      void current.refetch();
      void previous.refetch();
    },
  };
}
