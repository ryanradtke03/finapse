import { ChevronDown, ChevronUp } from "lucide-react";
import type { Change } from "../../lib/spending";

interface ChangeChevronProps {
  change: Change;
  className?: string;
}

/** Points the way a figure moved: green when that's good, red when it isn't. */
export function ChangeChevron({
  change,
  className = "size-4",
}: ChangeChevronProps) {
  const Icon = change.direction === "up" ? ChevronUp : ChevronDown;
  return (
    <Icon
      aria-hidden="true"
      strokeWidth={2.5}
      className={`shrink-0 ${change.isGood ? "text-accent" : "text-danger"} ${className}`}
    />
  );
}
