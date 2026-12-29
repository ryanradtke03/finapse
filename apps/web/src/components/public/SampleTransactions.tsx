import { formatTransactionAmount } from "../../lib/format";
import { CategoryLabel } from "../ui/CategoryLabel";
import { SAMPLE_TRANSACTIONS } from "./sampleData";

export function SampleTransactions() {
  return (
    <ul className="divide-y divide-line-soft rounded-panel bg-raised px-5.5 py-2">
      {SAMPLE_TRANSACTIONS.map(({ merchant, category, date, amount }) => (
        <li
          key={merchant}
          className="flex min-h-16.5 items-center justify-between gap-4 text-[15px] font-medium"
        >
          <span className="flex min-w-0 flex-col gap-1">
            {merchant}
            <span className="flex text-[13px] font-normal text-muted">
              <CategoryLabel category={category}> · {date}</CategoryLabel>
            </span>
          </span>
          {formatTransactionAmount(amount)}
        </li>
      ))}
    </ul>
  );
}
