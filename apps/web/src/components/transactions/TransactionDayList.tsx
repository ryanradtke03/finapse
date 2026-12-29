import type { Transaction } from "@finapse/types";
import { formatTransactionAmount } from "../../lib/format";
import { formatDayHeading, groupByDay } from "../../lib/transactions";
import { TransactionRow } from "./TransactionRow";

interface TransactionDayListProps {
  transactions: Transaction[];
  /** More pages exist, so the last day here may be missing transactions. */
  hasMore: boolean;
  onSelect: (id: string) => void;
}

/** The list on phones: one card per day. */
export function TransactionDayList({
  transactions,
  hasMore,
  onSelect,
}: TransactionDayListProps) {
  const days = groupByDay(transactions);

  return (
    <div className="flex flex-col gap-3">
      {days.map(({ date, net, transactions: rows }, index) => {
        const isComplete = !hasMore || index < days.length - 1;
        return (
          <section
            key={date}
            className="rounded-panel bg-panel px-5 pt-4.5 pb-1.5"
          >
            <div className="flex justify-between gap-3 text-[13px] text-muted">
              <h2 className="font-medium">{formatDayHeading(date)}</h2>
              {isComplete && <span>{formatTransactionAmount(net)}</span>}
            </div>
            <div className="divide-y divide-line-soft">
              {rows.map((transaction) => (
                <TransactionRow
                  key={transaction.id}
                  transaction={transaction}
                  onSelect={onSelect}
                />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
