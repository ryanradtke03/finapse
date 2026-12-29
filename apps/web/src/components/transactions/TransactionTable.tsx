import type { Transaction } from "@finapse/types";
import { useAccounts } from "../../hooks/useAccounts";
import { formatShortDate } from "../../lib/format";
import { getEffectiveCategory } from "../../lib/transactionCategories";
import { getMerchantName } from "../../lib/transactions";
import { CategoryLabel } from "../ui/CategoryLabel";
import { Panel } from "../ui/Panel";
import { TransactionAmount } from "./TransactionAmount";

interface TransactionTableProps {
  transactions: Transaction[];
  onSelect: (id: string) => void;
}

const COLUMNS = [
  { label: "Merchant", className: "w-[27%] xl:w-[34%]" },
  { label: "Category", className: "w-[20%]" },
  { label: "Account", className: "w-[26%] xl:w-[22%]" },
  { label: "Date", className: "w-[12%]" },
  { label: "Amount", className: "w-[15%] text-right xl:w-[12%]" },
];

/** The list from `md` up. */
export function TransactionTable({
  transactions,
  onSelect,
}: TransactionTableProps) {
  const { accountLabels } = useAccounts();

  return (
    <Panel>
      {/* Cell padding hangs outside the panel's, so row highlights have air. */}
      <div className="-mx-2 -mt-3">
        <table className="w-full table-fixed text-left text-[15px] text-muted">
          <thead className="border-b border-line text-sm">
            <tr>
              {COLUMNS.map(({ label, className }) => (
                <th
                  key={label}
                  scope="col"
                  className={`px-2 py-3 font-normal ${className}`}
                >
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line-soft">
            {transactions.map((transaction) => (
              <tr
                key={transaction.id}
                onClick={() => onSelect(transaction.id)}
                className="cursor-pointer hover:bg-hover"
              >
                <th scope="row" className="p-0 font-medium text-ink">
                  {/* For keyboards. Its click bubbles up to the row. */}
                  <button
                    type="button"
                    className="block w-full truncate px-2 py-4.5 text-left focus-visible:-outline-offset-2"
                  >
                    {getMerchantName(transaction)}
                  </button>
                </th>
                <td className="px-2">
                  <CategoryLabel category={getEffectiveCategory(transaction)} />
                </td>
                <td className="px-2 py-2 wrap-anywhere">
                  {accountLabels.get(transaction.accountId)}
                </td>
                <td className="px-2 whitespace-nowrap">
                  {formatShortDate(transaction.date)}
                </td>
                <td className="px-2 text-right font-medium">
                  <TransactionAmount amount={Number(transaction.amount)} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}
