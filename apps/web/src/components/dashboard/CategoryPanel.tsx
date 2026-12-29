import type { TransactionSummary } from "../../api/transactions";
import { groupTopCategories } from "../../lib/spending";
import {
  getTransactionCategoryColor,
  getTransactionCategoryLabel,
} from "../../lib/transactionCategories";
import { EmptyState, ListSkeleton } from "../ui/PageState";
import { Panel } from "../ui/Panel";
import { SpendingBar } from "./SpendingBar";

interface CategoryPanelProps {
  byCategory?: TransactionSummary["byCategory"];
  /** Categories the dashboard is filtered to. */
  selected?: string[];
  /** Gets an empty list when the selected row is clicked again. */
  onSelect: (categories: string[]) => void;
}

/** Spending by category. Clicking one filters the dashboard to it. */
export function CategoryPanel({
  byCategory,
  selected = [],
  onSelect,
}: CategoryPanelProps) {
  return (
    <Panel title="Where it went">
      {!byCategory ? (
        <ListSkeleton rows={7} />
      ) : byCategory.length === 0 ? (
        <EmptyState title="No spending in this time frame" />
      ) : (
        <CategoryBars
          byCategory={byCategory}
          selected={selected}
          onSelect={onSelect}
        />
      )}
    </Panel>
  );
}

function CategoryBars({
  byCategory,
  selected,
  onSelect,
}: Required<CategoryPanelProps>) {
  const rows = groupTopCategories(byCategory);
  const max = Math.max(...rows.map((row) => row.total));

  return (
    <ul className="-mx-3 flex flex-col">
      {rows.map(({ categories, total }) => {
        const [category] = categories;
        const isOther = categories.length > 1;
        const isSelected =
          categories.length === selected.length &&
          categories.every((value) => selected.includes(value));
        return (
          <li key={isOther ? "other" : category}>
            <button
              type="button"
              aria-pressed={isSelected}
              onClick={() => onSelect(isSelected ? [] : categories)}
              className={`w-full rounded-field px-3 py-2.5 text-left transition-colors duration-150 ${
                isSelected ? "bg-raised" : "hover:bg-hover"
              }`}
            >
              <SpendingBar
                label={
                  isOther ? "Other" : getTransactionCategoryLabel(category)
                }
                amount={total}
                max={max}
                color={
                  isOther
                    ? "var(--color-muted)"
                    : getTransactionCategoryColor(category)
                }
              />
            </button>
          </li>
        );
      })}
    </ul>
  );
}
