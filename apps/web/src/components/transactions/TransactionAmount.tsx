import { formatTransactionAmount } from "../../lib/format";

interface TransactionAmountProps {
  /** Signed as the API stores it: negative is money in. */
  amount: number;
  className?: string;
}

/** Signed amount. Money in is green. */
export function TransactionAmount({
  amount,
  className = "",
}: TransactionAmountProps) {
  return (
    <span
      className={`whitespace-nowrap ${amount < 0 ? "text-accent" : "text-ink"} ${className}`}
    >
      {formatTransactionAmount(amount)}
    </span>
  );
}
