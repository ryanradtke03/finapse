import { TIME_FRAME_OPTIONS } from "../../lib/dateRanges";
import { formatShortDate } from "../../lib/format";
import type { SpendingReport } from "../../lib/spending";
import { SpendingChart } from "../charts/SpendingChart";
import { SpendingLegend } from "../charts/SpendingLegend";
import { EmptyState, Skeleton } from "../ui/PageState";
import { Panel } from "../ui/Panel";
import { SpendingBar } from "./SpendingBar";

interface SpendingPanelProps {
  report?: SpendingReport;
  /** Time frame preset, such as "30d". Absent for concrete dates. */
  range?: string;
  onSelectDay: (date: string) => void;
}

export function SpendingPanel({
  report,
  range,
  onSelectDay,
}: SpendingPanelProps) {
  return (
    <Panel title="Spending">
      {report ? (
        <SpendingOverTime
          report={report}
          range={range}
          onSelectDay={onSelectDay}
        />
      ) : (
        <div role="status">
          <span className="sr-only">Loading</span>
          <Skeleton className="h-68 md:h-88" />
        </div>
      )}
    </Panel>
  );
}

function SpendingOverTime({
  report,
  range,
  onSelectDay,
}: SpendingPanelProps & { report: SpendingReport }) {
  const { period, days, spent, before, runningTotals } = report;

  if (spent === 0 && !before?.spent) {
    return <EmptyState title="No spending in this time frame" />;
  }

  // A line needs more than one point, so a single day is compared directly.
  if (days === 1) return <DayComparison report={report} />;

  const preset = TIME_FRAME_OPTIONS.find((option) => option.value === range);
  const dates = `${formatShortDate(period.startDate)} – ${formatShortDate(period.endDate)}`;

  return (
    <div className="flex flex-col gap-5">
      <SpendingLegend
        currentLabel={preset?.label ?? dates}
        previousLabel={before && `${days.toLocaleString()} days before`}
      />
      <SpendingChart data={runningTotals} onSelectDay={onSelectDay} />
    </div>
  );
}

function DayComparison({ report }: { report: SpendingReport }) {
  const { period, spent, before } = report;
  const max = Math.max(spent, before?.spent ?? 0);

  return (
    <div className="flex flex-col gap-6">
      <SpendingBar
        label={formatShortDate(period.startDate)}
        amount={spent}
        max={max}
      />
      {before && (
        <SpendingBar
          label="The day before"
          amount={before.spent}
          max={max}
          color="var(--color-muted)"
        />
      )}
    </div>
  );
}
