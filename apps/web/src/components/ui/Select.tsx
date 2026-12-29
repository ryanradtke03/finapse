import { ChevronDown } from "lucide-react";
import type { ComponentProps } from "react";
import { fieldStyles } from "./fieldStyles";

/** Native select in the app's style. Wrap in `Field` for its label. */
export function Select({
  className = "",
  children,
  ...props
}: ComponentProps<"select">) {
  return (
    <span className="relative block min-w-0">
      <select
        {...props}
        className={`h-13 appearance-none truncate pr-11 ${fieldStyles} ${className}`}
      >
        {children}
      </select>
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 text-muted"
      />
    </span>
  );
}
