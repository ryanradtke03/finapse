import type { TransactionSummary } from "../../api/transactions";
import {
  getCategoryColor,
  getCategoryLabel,
  getMainCategory,
  hasSubcategories,
  isWithin,
  sumByMainCategory,
} from "../../lib/categories";
import { groupTopCategories } from "../../lib/spending";
import { Button } from "../ui/Button";
import { EmptyState, ListSkeleton } from "../ui/PageState";
import { Panel } from "../ui/Panel";
import { SpendingBar } from "./SpendingBar";

type CategorySpending = TransactionSummary["byCategory"];

interface CategoryPanelProps {
  byCategory?: CategorySpending;
  /** Categories the dashboard is filtered to. */
  selected?: string[];
  /** Gets an empty list to show everything again. */
  onSelect: (categories: string[]) => void;
}

/**
 * Spending by main category. Clicking one filters the dashboard to it, and
 * opens its subcategories when it has any.
 */
export function CategoryPanel({
  byCategory,
  selected = [],
  onSelect,
}: CategoryPanelProps) {
  const main = selected.length === 1 ? getMainCategory(selected[0]) : undefined;
  const openCategory = main && hasSubcategories(main) ? main : undefined;

  return (
    <Panel
      title={openCategory ? getCategoryLabel(openCategory) : "Where it went"}
      action={
        openCategory && (
          <Button variant="secondary" size="sm" onClick={() => onSelect([])}>
            All categories
          </Button>
        )
      }
    >
      {!byCategory ? (
        <ListSkeleton rows={7} />
      ) : byCategory.length === 0 ? (
        <EmptyState title="No spending in this time frame" />
      ) : openCategory ? (
        <SubcategoryBars
          main={openCategory}
          byCategory={byCategory}
          selected={selected}
          onSelect={onSelect}
        />
      ) : (
        <MainCategoryBars
          byCategory={byCategory}
          selected={selected}
          onSelect={onSelect}
        />
      )}
    </Panel>
  );
}

interface BarsProps {
  byCategory: CategorySpending;
  selected: string[];
  onSelect: (categories: string[]) => void;
}

function MainCategoryBars({ byCategory, selected, onSelect }: BarsProps) {
  const rows = groupTopCategories(sumByMainCategory(byCategory));
  const max = Math.max(...rows.map((row) => row.total));

  return (
    <ul className="-mx-3 flex flex-col">
      {rows.map(({ categories, total }) => {
        const [category] = categories;
        const isRest = categories.length > 1;
        const isSelected =
          categories.length === selected.length &&
          categories.every((value) => selected.includes(value));
        return (
          <li key={isRest ? "rest" : category}>
            <BarButton
              pressed={isSelected}
              onClick={() => onSelect(isSelected ? [] : categories)}
              label={isRest ? "Everything else" : getCategoryLabel(category)}
              amount={total}
              max={max}
              color={isRest ? "var(--color-muted)" : getCategoryColor(category)}
            />
          </li>
        );
      })}
    </ul>
  );
}

function SubcategoryBars({
  main,
  byCategory,
  selected,
  onSelect,
}: BarsProps & { main: string }) {
  // Until the filtered figures arrive, the previous ones are still here.
  const rows = byCategory.filter((row) => isWithin(row.category, main));
  const max = Math.max(...rows.map((row) => row.total));
  const color = getCategoryColor(main);

  return (
    <ul className="-mx-3 flex flex-col">
      {rows.map(({ category, total }) => {
        // Filed under the main category only, so there is nothing to open.
        if (category === main) {
          return (
            <li key={category} className="px-3 py-2.5">
              <SpendingBar
                label="No subcategory"
                amount={total}
                max={max}
                color={color}
              />
            </li>
          );
        }
        const isSelected = selected.includes(category);
        return (
          <li key={category}>
            <BarButton
              pressed={isSelected}
              onClick={() => onSelect([isSelected ? main : category])}
              label={getCategoryLabel(category)}
              amount={total}
              max={max}
              color={color}
            />
          </li>
        );
      })}
    </ul>
  );
}

interface BarButtonProps {
  pressed: boolean;
  onClick: () => void;
  label: string;
  amount: number;
  max: number;
  color: string;
}

function BarButton({ pressed, onClick, ...bar }: BarButtonProps) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={`w-full rounded-field px-3 py-2.5 text-left transition-colors duration-150 ${
        pressed ? "bg-raised" : "hover:bg-hover"
      }`}
    >
      <SpendingBar {...bar} />
    </button>
  );
}
