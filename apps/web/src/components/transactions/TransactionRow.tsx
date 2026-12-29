import type { Transaction } from "@finapse/types";
import { formatShortDate } from "../../lib/format";
import { getEffectiveCategory } from "../../lib/transactionCategories";
import { getMerchantName } from "../../lib/transactions";
import { CategoryLabel } from "../ui/CategoryLabel";
import { TransactionAmount } from "./TransactionAmount";

interface TransactionRowProps {
  transaction: Transaction;
  onSelect: (id: string) => void;
  showDate?: boolean;
}

/** Compact list row. Put `divide-y divide-line-soft` on the parent. */
export function TransactionRow({
  transaction,
  onSelect,
  showDate = false,
}: TransactionRowProps) {
  return (
    <button
      type="button"
      onClick={() => onSelect(transaction.id)}
      className="relative isolate flex min-h-16.5 w-full items-center justify-between gap-4 py-2.5 text-left before:absolute before:-inset-x-3 before:inset-y-1 before:-z-10 before:rounded-field hover:before:bg-hover"
    >
      <span className="flex min-w-0 flex-col gap-1">
        <span className="truncate text-[15px] font-medium">
          {getMerchantName(transaction)}
        </span>
        <span className="flex min-w-0 text-[13px] text-muted">
          <CategoryLabel category={getEffectiveCategory(transaction)}>
            {showDate && ` · ${formatShortDate(transaction.date)}`}
          </CategoryLabel>
        </span>
      </span>
      <TransactionAmount
        amount={Number(transaction.amount)}
        className="text-[15px] font-medium"
      />
    </button>
  );
}
