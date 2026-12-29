import type { ReactNode } from "react";

/** Small pill for something attached to a transaction. */
export function Tag({ children }: { children: ReactNode }) {
  return (
    <span className="shrink-0 rounded-full bg-raised px-3 py-0.5 text-sm">
      {children}
    </span>
  );
}
