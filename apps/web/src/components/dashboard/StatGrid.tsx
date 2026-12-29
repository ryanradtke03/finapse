import { formatWholeMoney } from "../../lib/format";
import {
  formatTrend,
  formatWholeBalance,
  type SpendingReport,
} from "../../lib/spending";
import { Skeleton } from "../ui/PageState";
import { StatCard } from "../ui/StatCard";

const GRID = "grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4";

/** Headline figures. Without a report, placeholders of the same size. */
export function StatGrid({ report }: { report?: SpendingReport }) {
  if (!report) {
    return (
      <div role="status" className={GRID}>
        <span className="sr-only">Loading</span>
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton
            key={i}
            className="h-28 rounded-card md:h-37 md:rounded-card-lg"
          />
        ))}
      </div>
    );
  }

  const { spent, income, kept, averagePerDay, elapsedDays, before } = report;

  return (
    <dl className={GRID}>
      <StatCard
        label="Spending"
        value={formatWholeMoney(spent)}
        note={before && formatTrend(spent, before.spent)}
      />
      <StatCard
        label="Income"
        value={formatWholeMoney(income)}
        note={before && formatTrend(income, before.income)}
        tone="positive"
      />
      <StatCard
        label="Kept"
        value={formatWholeBalance(kept)}
        note={before && formatTrend(kept, before.kept)}
      />
      <StatCard
        label="Average a day"
        value={formatWholeMoney(averagePerDay)}
        note={
          elapsedDays === 0
            ? "Hasn't started yet"
            : `Over ${elapsedDays.toLocaleString()} ${elapsedDays === 1 ? "day" : "days"}`
        }
      />
    </dl>
  );
}
