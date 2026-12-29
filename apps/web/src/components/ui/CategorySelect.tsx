import { useCustomCategories } from "../../hooks/useCategoryOptions";
import {
  CATEGORY_TREE,
  getCategoryLabel,
  isCustomCategory,
  NON_SPENDING_CATEGORIES,
} from "../../lib/categories";
import { Select } from "./Select";

interface CategorySelectProps {
  /** These three come from `Field`: spread its `control` here. */
  id?: string;
  "aria-invalid"?: true;
  "aria-describedby"?: string;
  value: string;
  onChange: (value: string) => void;
  /** Leaves out income and transfers. */
  spendingOnly?: boolean;
  placeholder?: string;
}

/**
 * Category picker for transactions and budgets. The first choice in a group is
 * the main category itself, so a subcategory is never required.
 */
export function CategorySelect({
  value,
  onChange,
  spendingOnly = false,
  placeholder = "Choose a category",
  ...control
}: CategorySelectProps) {
  const customCategories = useCustomCategories();
  const custom =
    isCustomCategory(value) && !customCategories.includes(value)
      ? [...customCategories, value]
      : customCategories;

  const groups = CATEGORY_TREE.filter(
    ({ main }) => !spendingOnly || !NON_SPENDING_CATEGORIES.includes(main),
  );

  return (
    <Select
      {...control}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      <option value="" disabled>
        {placeholder}
      </option>
      {groups.map(({ main, subcategories }) =>
        subcategories.length === 0 ? (
          <CategoryOption key={main} value={main} />
        ) : (
          <optgroup key={main} label={getCategoryLabel(main)}>
            {[main, ...subcategories].map((category) => (
              <CategoryOption key={category} value={category} />
            ))}
          </optgroup>
        ),
      )}
      {custom.length > 0 && (
        <optgroup label="Custom">
          {custom.map((category) => (
            <CategoryOption key={category} value={category} />
          ))}
        </optgroup>
      )}
    </Select>
  );
}

function CategoryOption({ value }: { value: string }) {
  return <option value={value}>{getCategoryLabel(value)}</option>;
}
