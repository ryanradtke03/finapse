import type { ReactNode } from "react";
import { Skeleton } from "../ui/PageState";

export function BudgetGrid({ children }: { children: ReactNode }) {
  return (
    <div className="grid gap-3 md:grid-cols-2 md:gap-4 xl:grid-cols-3">
      {children}
    </div>
  );
}

export function BudgetGridSkeleton() {
  return (
    <div role="status">
      <span className="sr-only">Loading budgets</span>
      <BudgetGrid>
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton
            key={i}
            className="h-42 rounded-panel md:h-45 md:rounded-card-lg"
          />
        ))}
      </BudgetGrid>
    </div>
  );
}
