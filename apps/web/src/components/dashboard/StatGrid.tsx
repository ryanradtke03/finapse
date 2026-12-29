import { formatWholeBalance, formatWholeMoney } from "../../lib/format";
import { getTrend, type SpendingReport } from "../../lib/spending";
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
        value={formatWholeBalance(spent)}
        trend={before && getTrend(spent, before.spent, "lower")}
      />
      <StatCard
        label="Income"
        value={formatWholeMoney(income)}
        trend={before && getTrend(income, before.income, "higher")}
        tone="positive"
      />
      <StatCard
        label="Kept"
        value={formatWholeBalance(kept)}
        trend={before && getTrend(kept, before.kept, "higher")}
      />
      <StatCard
        label="Average a day"
        value={formatWholeBalance(averagePerDay)}
        note={
          elapsedDays === 0
            ? "Hasn't started yet"
            : `Over ${elapsedDays.toLocaleString()} ${elapsedDays === 1 ? "day" : "days"}`
        }
      />
    </dl>
  );
}
