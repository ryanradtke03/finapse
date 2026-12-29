import { Ellipsis } from "lucide-react";
import { getUsageTone, type BudgetUsage } from "../../lib/budgets";
import { formatWholeMoney } from "../../lib/format";
import { getTransactionCategoryLabel } from "../../lib/transactionCategories";
import { IconButton } from "../ui/IconButton";
import { ProgressBar } from "../ui/ProgressBar";
import { USAGE_BAR, USAGE_TEXT } from "./usageStyles";

interface BudgetCardProps {
  usage: BudgetUsage;
  onEdit: () => void;
}

export function BudgetCard({ usage, onEdit }: BudgetCardProps) {
  const { budget, limit, spent } = usage;
  const label = getTransactionCategoryLabel(budget.category);
  const tone = getUsageTone(spent, limit);

  return (
    <article className="flex min-w-0 flex-col gap-3.5 rounded-panel bg-panel px-5 py-6 md:rounded-card-lg md:px-7.5 md:py-7">
      <div className="flex items-center gap-3">
        <h2 className="min-w-0 flex-1 truncate font-medium">{label}</h2>
        <IconButton
          label={`Edit ${label} budget`}
          className="-my-2.5 -mr-3"
          onClick={onEdit}
        >
          <Ellipsis className="size-5" />
        </IconButton>
      </div>
      <p
        className={`text-2xl leading-tight font-medium tracking-[-0.04em] md:text-[28px] ${USAGE_TEXT[tone]}`}
      >
        {formatWholeMoney(limit - spent)} {spent > limit ? "over" : "left"}
      </p>
      <ProgressBar value={spent} max={limit} color={USAGE_BAR[tone]} />
      <p className="text-sm text-muted">
        {formatWholeMoney(spent)} of {formatWholeMoney(limit)}
      </p>
    </article>
  );
}
