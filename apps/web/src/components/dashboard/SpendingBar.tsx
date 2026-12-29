import { formatWholeBalance } from "../../lib/format";
import { ProgressBar } from "../ui/ProgressBar";

interface SpendingBarProps {
  label: string;
  /** Below zero when refunds outweigh what was spent. */
  amount: number;
  /** Amount that fills the whole bar. */
  max: number;
  /** Any CSS color. */
  color?: string;
}

/** A labeled amount over a bar. Spans only, so it can sit inside a button. */
export function SpendingBar({ label, amount, max, color }: SpendingBarProps) {
  return (
    <span className="flex flex-col gap-2.5 text-[15px]">
      <span className="flex justify-between gap-3">
        <span className="min-w-0 truncate">{label}</span>
        <span className="font-medium">{formatWholeBalance(amount)}</span>
      </span>
      <ProgressBar value={amount} max={max} color={color} />
    </span>
  );
}
