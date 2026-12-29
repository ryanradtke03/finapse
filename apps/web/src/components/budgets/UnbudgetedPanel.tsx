import type { TransactionSummary } from "../../api/transactions";
import { formatWholeMoney } from "../../lib/format";
import { getTransactionCategoryLabel } from "../../lib/transactionCategories";
import { Button } from "../ui/Button";
import { Panel } from "../ui/Panel";

interface UnbudgetedPanelProps {
  rows: TransactionSummary["byCategory"];
  onSetBudget: (category: string) => void;
}

/** Categories with spending that no budget covers. */
export function UnbudgetedPanel({ rows, onSetBudget }: UnbudgetedPanelProps) {
  const total = rows.reduce((sum, row) => sum + row.total, 0);

  return (
    <Panel title="No budget yet">
      <p className="mb-5 text-[15px] leading-relaxed text-muted">
        You spent {formatWholeMoney(total)} in {rows.length}{" "}
        {rows.length === 1 ? "category" : "categories"} without a budget.
      </p>
      <ul>
        {rows.map((row) => {
          const label = getTransactionCategoryLabel(row.category);
          return (
            <li
              key={row.category}
              className="flex min-h-18 flex-wrap items-center gap-x-3.5 gap-y-2 border-t border-line-soft py-3"
            >
              <span className="min-w-0 flex-1 basis-32 break-words">
                {label}
              </span>
              <span className="ml-auto flex items-center gap-3.5 font-medium">
                {formatWholeMoney(row.total)}
                <Button
                  variant="secondary"
                  size="sm"
                  aria-label={`Set budget for ${label}`}
                  onClick={() => onSetBudget(row.category)}
                >
                  Set budget
                </Button>
              </span>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}
