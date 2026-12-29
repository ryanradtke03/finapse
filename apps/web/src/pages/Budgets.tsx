import type { Budget } from "@finapse/types";
import { Plus } from "lucide-react";
import { useState } from "react";
import { BudgetCard } from "../components/budgets/BudgetCard";
import { BudgetDialog } from "../components/budgets/BudgetDialog";
import {
  BudgetGrid,
  BudgetGridSkeleton,
} from "../components/budgets/BudgetGrid";
import { MonthSwitcher } from "../components/budgets/MonthSwitcher";
import { NoBudgetsPanel } from "../components/budgets/NoBudgetsPanel";
import { UnbudgetedPanel } from "../components/budgets/UnbudgetedPanel";
import { USAGE_BAR } from "../components/budgets/usageStyles";
import { PageBody, PageHero } from "../components/layout/PageHero";
import { Button } from "../components/ui/Button";
import { ErrorState, Skeleton } from "../components/ui/PageState";
import { Panel } from "../components/ui/Panel";
import { ProgressBar } from "../components/ui/ProgressBar";
import { useBudgets } from "../hooks/useBudgets";
import { useTransactionSummary } from "../hooks/useTransactions";
import {
  describeMonth,
  getBudgetUsage,
  getUnbudgeted,
  getUsageTone,
} from "../lib/budgets";
import { presetRange, shiftPeriod } from "../lib/dateRanges";
import { formatWholeMoney } from "../lib/format";

type OpenDialog = { budget?: Budget; defaultCategory?: string };

export default function Budgets() {
  const [month, setMonth] = useState(() => presetRange("month"));
  const [dialog, setDialog] = useState<OpenDialog | null>(null);

  const budgetsQuery = useBudgets(month.startDate);
  const summaryQuery = useTransactionSummary(month);
  const queries = [budgetsQuery, summaryQuery];

  const failed = queries.some((q) => q.isLoadingError);
  // Placeholder data belongs to the month that was open before this one.
  const loading =
    !failed && queries.some((q) => q.isPending || q.isPlaceholderData);
  const ready = !failed && !loading;

  const budgets = budgetsQuery.data ?? [];
  const byCategory = summaryQuery.data?.byCategory ?? [];
  const spent = summaryQuery.data?.totalSpent ?? 0;

  const usage = getBudgetUsage(budgets, byCategory);
  const unbudgeted = getUnbudgeted(budgets, byCategory);
  const limit = usage.reduce((sum, u) => sum + u.limit, 0);
  const hasBudgets = ready && budgets.length > 0;

  const hero = hasBudgets
    ? {
        ...describeMonth(spent, limit, month),
        figure: formatWholeMoney(limit - spent),
      }
    : loading
      ? {
          title: "Left to spend",
          figure: <Skeleton className="h-[1em] w-[2.2em]" />,
        }
      : { title: "Budgets" };

  return (
    <>
      <title>Budgets | Finapse</title>
      <PageHero
        {...hero}
        lead={
          <MonthSwitcher
            month={month.startDate}
            onStep={(direction) =>
              setMonth((m) => shiftPeriod(m.startDate, m.endDate, direction))
            }
          />
        }
        action={
          <Button
            className="max-lg:min-h-11 max-lg:px-4.5"
            disabled={!ready}
            onClick={() => setDialog({})}
          >
            <Plus className="size-4" />
            <span>
              Create<span className="max-lg:sr-only"> budget</span>
            </span>
          </Button>
        }
      >
        {hasBudgets && (
          <div className="w-full max-w-130">
            <ProgressBar
              value={spent}
              max={limit}
              color={USAGE_BAR[getUsageTone(spent, limit)]}
            />
          </div>
        )}
      </PageHero>

      <PageBody>
        {failed && (
          <Panel>
            <ErrorState
              title="We couldn't load your budgets"
              onRetry={() => queries.forEach((q) => q.refetch())}
            />
          </Panel>
        )}
        {loading && <BudgetGridSkeleton />}
        {ready && !hasBudgets && (
          <NoBudgetsPanel
            key={month.startDate}
            month={month}
            onCreate={() => setDialog({})}
          />
        )}
        {hasBudgets && (
          <BudgetGrid>
            {usage.map((item) => (
              <BudgetCard
                key={item.budget.id}
                usage={item}
                onEdit={() => setDialog({ budget: item.budget })}
              />
            ))}
          </BudgetGrid>
        )}
        {ready && unbudgeted.length > 0 && (
          <UnbudgetedPanel
            rows={unbudgeted}
            onSetBudget={(defaultCategory) => setDialog({ defaultCategory })}
          />
        )}
      </PageBody>

      {dialog && (
        <BudgetDialog
          {...dialog}
          month={month}
          budgets={budgets}
          byCategory={byCategory}
          onClose={() => setDialog(null)}
        />
      )}
    </>
  );
}
