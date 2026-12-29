import { ChevronDown } from "lucide-react";
import { useMemo, useState } from "react";
import { useCategoryFilterOptions } from "../../hooks/useCategoryOptions";
import {
  getPrimaryCategory,
  getPrimaryCategoryLabel,
} from "../../lib/transactionCategories";
import { IconButton } from "../ui/IconButton";
import { CheckboxRow } from "./CheckboxRow";
import { FilterMenu } from "./FilterMenu";
import { summarizeSelection, toggle } from "./selection";

type CategoryOption = ReturnType<typeof useCategoryFilterOptions>[number];

const OTHER_KEY = "__OTHER__";

/** Bucket detailed categories under their broad one, with "Other" last. */
function groupByPrimary(options: CategoryOption[]) {
  const groups = Object.entries(
    options.reduce<Record<string, CategoryOption[]>>((acc, option) => {
      const key = getPrimaryCategory(option.value) ?? OTHER_KEY;
      (acc[key] ??= []).push(option);
      return acc;
    }, {}),
  ).map(([key, children]) => ({
    key,
    label: key === OTHER_KEY ? "Other" : getPrimaryCategoryLabel(key),
    children: children.sort((a, b) => a.label.localeCompare(b.label)),
  }));

  return groups.sort((a, b) => {
    if (a.key === OTHER_KEY) return 1;
    if (b.key === OTHER_KEY) return -1;
    return a.label.localeCompare(b.label);
  });
}

interface CategoryFilterProps {
  values: string[];
  onChange: (values: string[]) => void;
}

/**
 * Two levels: broad buckets (Food & Drink, Shopping, …), each expandable to
 * its detailed categories. Picking a bucket is a shortcut for picking all of
 * its children, so `values` is always a plain list of detailed categories.
 */
export function CategoryFilter({ values, onChange }: CategoryFilterProps) {
  const options = useCategoryFilterOptions();
  const groups = useMemo(() => groupByPrimary(options), [options]);
  const [expanded, setExpanded] = useState<string[]>([]);

  return (
    <FilterMenu
      title="Categories"
      {...summarizeSelection(values, "categories", options)}
    >
      {() => (
        <>
          <CheckboxRow
            label="All categories"
            checked={values.length === 0}
            onChange={() => onChange([])}
          />
          {groups.map((group) => {
            const childValues = group.children.map((child) => child.value);
            const selected = childValues.filter((v) => values.includes(v));
            const isExpanded = expanded.includes(group.key);
            return (
              <div key={group.key}>
                <div className="flex items-center">
                  <CheckboxRow
                    label={group.label}
                    note={String(childValues.length)}
                    checked={selected.length === childValues.length}
                    indeterminate={
                      selected.length > 0 &&
                      selected.length < childValues.length
                    }
                    onChange={() => onChange(toggle(values, childValues))}
                  />
                  <IconButton
                    label={`Show ${group.label} categories`}
                    aria-expanded={isExpanded}
                    onClick={() => setExpanded(toggle(expanded, [group.key]))}
                  >
                    <ChevronDown
                      className={`size-4 transition-transform duration-150 ${isExpanded ? "rotate-180" : ""}`}
                    />
                  </IconButton>
                </div>
                {isExpanded && (
                  <div className="flex flex-col pl-7">
                    {group.children.map((child) => (
                      <CheckboxRow
                        key={child.value}
                        label={child.label}
                        color={child.color}
                        checked={values.includes(child.value)}
                        onChange={() => onChange(toggle(values, [child.value]))}
                      />
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </>
      )}
    </FilterMenu>
  );
}
