import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { useCategoryFilterTree } from "../../hooks/useCategoryOptions";
import { getCategoryColor, getCategoryLabel } from "../../lib/categories";
import { IconButton } from "../ui/IconButton";
import { CheckboxRow } from "./CheckboxRow";
import { FilterMenu } from "./FilterMenu";
import { summarizeSelection, toggle } from "./selection";

type CategoryGroup = ReturnType<typeof useCategoryFilterTree>[number];

interface CategoryFilterProps {
  values: string[];
  onChange: (values: string[]) => void;
  subscriptionsOnly: boolean;
  onSubscriptionsOnlyChange: (subscriptionsOnly: boolean) => void;
}

/**
 * Main categories, each expandable to its subcategories, plus the subscription
 * tag. A main category in `values` stands for everything under it.
 */
export function CategoryFilter({
  values,
  onChange,
  subscriptionsOnly,
  onSubscriptionsOnlyChange,
}: CategoryFilterProps) {
  const groups = useCategoryFilterTree();
  const summary = summarizeSelection(
    values,
    "categories",
    values.map((value) => ({ value, label: getCategoryLabel(value) })),
  );

  return (
    <FilterMenu
      title="Categories"
      {...(subscriptionsOnly ? addSubscriptions(values, summary) : summary)}
    >
      {() => (
        <>
          <CheckboxRow
            label="All categories"
            checked={values.length === 0}
            onChange={() => onChange([])}
          />
          {groups.map((group) => (
            <CategoryGroupRows
              key={group.main}
              group={group}
              values={values}
              onChange={onChange}
            />
          ))}
          <div className="mt-2 border-t border-line-soft pt-2">
            <CheckboxRow
              label="Subscriptions only"
              checked={subscriptionsOnly}
              onChange={() => onSubscriptionsOnlyChange(!subscriptionsOnly)}
            />
          </div>
        </>
      )}
    </FilterMenu>
  );
}

type Summary = ReturnType<typeof summarizeSelection>;

function addSubscriptions(values: string[], summary: Summary): Summary {
  return values.length === 0
    ? { summary: "Subscriptions", shortSummary: "Subscriptions" }
    : {
        summary: `${summary.summary}, subscriptions`,
        shortSummary: summary.shortSummary,
      };
}

interface CategoryGroupRowsProps {
  group: CategoryGroup;
  values: string[];
  onChange: (values: string[]) => void;
}

function CategoryGroupRows({
  group: { main, subcategories },
  values,
  onChange,
}: CategoryGroupRowsProps) {
  const [expanded, setExpanded] = useState(false);
  const label = getCategoryLabel(main);
  const mainSelected = values.includes(main);

  const toggleMain = () =>
    onChange(
      toggle(
        values.filter((value) => !subcategories.some((sub) => sub === value)),
        [main],
      ),
    );

  // With the whole group selected, unchecking one leaves the others.
  const toggleSubcategory = (subcategory: string) =>
    onChange(
      mainSelected
        ? [
            ...values.filter((value) => value !== main),
            ...subcategories.filter((value) => value !== subcategory),
          ]
        : toggle(values, [subcategory]),
    );

  return (
    <div>
      <div className="flex items-center">
        <CheckboxRow
          label={label}
          color={getCategoryColor(main)}
          checked={mainSelected}
          indeterminate={
            !mainSelected && subcategories.some((sub) => values.includes(sub))
          }
          onChange={toggleMain}
        />
        {subcategories.length > 0 && (
          <IconButton
            label={`Show ${label} subcategories`}
            aria-expanded={expanded}
            onClick={() => setExpanded(!expanded)}
          >
            <ChevronDown
              className={`size-4 transition-transform duration-150 ${expanded ? "rotate-180" : ""}`}
            />
          </IconButton>
        )}
      </div>
      {expanded && (
        <div className="pl-7">
          {subcategories.map((subcategory) => (
            <CheckboxRow
              key={subcategory}
              label={getCategoryLabel(subcategory)}
              checked={mainSelected || values.includes(subcategory)}
              onChange={() => toggleSubcategory(subcategory)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
