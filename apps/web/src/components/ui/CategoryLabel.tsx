import type { ReactNode } from "react";
import {
  getTransactionCategoryColor,
  getTransactionCategoryLabel,
} from "../../lib/transactionCategories";

interface CategoryLabelProps {
  category: string;
  /** Follows the name, such as " · Dec 28". */
  children?: ReactNode;
}

/** Category name with its color dot. */
export function CategoryLabel({ category, children }: CategoryLabelProps) {
  return (
    <span className="inline-flex max-w-full min-w-0 items-center gap-2">
      <span
        className="size-[7px] shrink-0 rounded-full"
        style={{ backgroundColor: getTransactionCategoryColor(category) }}
      />
      <span className="truncate">
        {getTransactionCategoryLabel(category)}
        {children}
      </span>
    </span>
  );
}
