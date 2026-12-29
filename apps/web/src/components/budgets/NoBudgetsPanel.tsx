import { useState } from "react";
import { useCopyBudgets } from "../../hooks/useBudgets";
import type { Month } from "../../lib/budgets";
import { shiftPeriod } from "../../lib/dateRanges";
import { getErrorMessage } from "../../lib/errors";
import { formatMonth } from "../../lib/format";
import { Button } from "../ui/Button";
import { EmptyState } from "../ui/PageState";
import { Panel } from "../ui/Panel";

interface NoBudgetsPanelProps {
  month: Month;
  onCreate: () => void;
}

/** Shown for a month without budgets. Offers last month's as a start. */
export function NoBudgetsPanel({ month, onCreate }: NoBudgetsPanelProps) {
  const copy = useCopyBudgets();
  const [error, setError] = useState("");

  const previous = shiftPeriod(month.startDate, month.endDate, -1).startDate;
  const previousName = formatMonth(previous);

  const handleCopy = async () => {
    setError("");
    try {
      const { copied } = await copy.mutateAsync({
        from: previous,
        to: month.startDate,
      });
      if (copied === 0) {
        setError(`There are no budgets in ${previousName} to copy.`);
      }
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <Panel>
      <EmptyState
        title={`No budgets for ${formatMonth(month.startDate)}`}
        description="Start from last month's budgets, or create a new one."
        action={
          <div className="flex flex-col items-center gap-4">
            <div className="flex flex-wrap justify-center gap-3">
              <Button
                variant="secondary"
                disabled={copy.isPending}
                onClick={handleCopy}
              >
                {copy.isPending ? "Copying…" : `Copy ${previousName}`}
              </Button>
              <Button onClick={onCreate}>Create budget</Button>
            </div>
            {error && (
              <p role="alert" className="text-sm text-danger">
                {error}
              </p>
            )}
          </div>
        }
      />
    </Panel>
  );
}
