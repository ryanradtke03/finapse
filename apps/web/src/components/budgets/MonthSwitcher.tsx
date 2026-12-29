import { ChevronLeft, ChevronRight } from "lucide-react";
import { formatMonth } from "../../lib/format";
import { IconButton } from "../ui/IconButton";

interface MonthSwitcherProps {
  /** First of the month, YYYY-MM-01. */
  month: string;
  onStep: (direction: -1 | 1) => void;
}

export function MonthSwitcher({ month, onStep }: MonthSwitcherProps) {
  return (
    <div className="flex items-center gap-1 rounded-full bg-raised">
      <IconButton label="Previous month" onClick={() => onStep(-1)}>
        <ChevronLeft className="size-4.5" />
      </IconButton>
      <span
        aria-live="polite"
        className="min-w-36 text-center text-[15px] font-medium"
      >
        {formatMonth(month)}
      </span>
      <IconButton label="Next month" onClick={() => onStep(1)}>
        <ChevronRight className="size-4.5" />
      </IconButton>
    </div>
  );
}
