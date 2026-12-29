import type { CategoryTrend, SpendingTrends } from "@finapse/types";
import { Link } from "react-router-dom";
import { getTransactionsHref } from "../../hooks/useTransactionFilters";
import { useSpendingTrends } from "../../hooks/useTransactions";
import { getCategoryLabel } from "../../lib/categories";
import { todayISO } from "../../lib/dateRanges";
import {
  formatDayOfMonth,
  formatLongDate,
  formatMonthName,
  formatWholeBalance,
  formatWholeMoney,
} from "../../lib/format";
import { getChange } from "../../lib/spending";
import { ChangeChevron } from "../ui/ChangeChevron";
import { ErrorState, ListSkeleton } from "../ui/PageState";
import { Panel } from "../ui/Panel";

interface TrendsPanelProps {
  accountIds?: string[];
}

/**
 * The categories furthest from what the user usually spends. Always about a
 * calendar month, whatever time frame the dashboard shows.
 */
export function TrendsPanel({ accountIds }: TrendsPanelProps) {
  const { data, isError, refetch } = useSpendingTrends({
    today: todayISO(),
    accountId: accountIds,
  });

  return (
    <Panel
      title={
        data?.isFullMonth
          ? `${formatMonthName(data.period.startDate)} vs your usual`
          : "This month vs your usual"
      }
    >
      {data ? (
        <Trends trends={data} accountIds={accountIds} />
      ) : isError ? (
        <ErrorState
          title="We couldn't compare your spending"
          onRetry={() => void refetch()}
        />
      ) : (
        <ListSkeleton rows={3} />
      )}
    </Panel>
  );
}

function Trends({
  trends,
  accountIds,
}: TrendsPanelProps & { trends: SpendingTrends }) {
  if (trends.changes.length === 0) {
    return (
      <p className="text-[15px] leading-relaxed text-muted">
        {describeNoChanges(trends)}
      </p>
    );
  }

  return (
    <ul className="-mx-3 flex flex-col">
      {trends.changes.map((trend) => (
        <li key={trend.category}>
          <TrendRow trend={trend} trends={trends} accountIds={accountIds} />
        </li>
      ))}
    </ul>
  );
}

function describeNoChanges({
  hasEnoughHistory,
  startsOn,
  isFullMonth,
}: SpendingTrends): string {
  if (hasEnoughHistory) {
    return isFullMonth
      ? "Every category ended the month close to your usual."
      : "You're on track. Every category is close to your usual so far.";
  }
  return startsOn
    ? `Comparisons start on ${formatLongDate(startsOn)}, once there are three full months to compare with.`
    : "Comparisons start once there are three full months of spending to compare with.";
}

interface TrendRowProps extends TrendsPanelProps {
  trend: CategoryTrend;
  trends: SpendingTrends;
}

function TrendRow({
  trend: { category, current, usual },
  trends: { period, isFullMonth },
  accountIds,
}: TrendRowProps) {
  const change = getChange(current, usual, "lower");
  if (!change) return null;

  // From the rounded figures, so the three amounts add up on screen.
  const difference = Math.round(current) - Math.round(usual);
  const spent = formatWholeBalance(current);
  const usually =
    Math.round(usual) === 0
      ? "usually nothing"
      : `usually about ${formatWholeBalance(usual)}`;
  const headline = `${getCategoryLabel(category)} ${isFullMonth ? "was" : "is"} ${change.direction} ${formatWholeMoney(difference)}`;

  return (
    <Link
      to={getTransactionsHref({
        category: [category],
        accountId: accountIds,
        ...period,
      })}
      className="flex items-start gap-3 rounded-field px-3 py-2.5 transition-colors duration-150 hover:bg-hover"
    >
      <ChangeChevron change={change} className="mt-0.5 size-5" />
      <span className="flex min-w-0 flex-col gap-1">
        <span className="font-medium">{headline}</span>
        <span className="text-sm text-muted">
          {isFullMonth
            ? `${spent} in total, ${usually}`
            : `${spent} so far, ${usually} by the ${formatDayOfMonth(period.endDate)}`}
        </span>
      </span>
    </Link>
  );
}
