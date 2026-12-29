import type { Transaction } from "@finapse/types";
import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";
import { useAccounts } from "../../hooks/useAccounts";
import { formatLongDate } from "../../lib/format";
import { getEffectiveCategory } from "../../lib/transactionCategories";
import { Button } from "../ui/Button";
import { CategoryLabel } from "../ui/CategoryLabel";
import { ReferenceNumber } from "./ReferenceNumber";

interface TransactionDetailsProps {
  transaction: Transaction;
  onEdit: () => void;
  onDelete: () => void;
}

/** Read-only view inside TransactionDetailDialog. */
export function TransactionDetails({
  transaction,
  onEdit,
  onDelete,
}: TransactionDetailsProps) {
  const { accountLabels } = useAccounts();
  // Only hand-entered rows can be deleted. A synced one would come back on the
  // next bank sync. They also have no bank reference numbers.
  const isManual = transaction.source === "MANUAL";
  const { paymentChannel, location, merchantEntityId } = transaction;

  return (
    <>
      <dl className="divide-y divide-line-soft border-t border-line-soft">
        <DetailRow label="Date">{formatLongDate(transaction.date)}</DetailRow>
        <DetailRow label="Category">
          <CategoryLabel category={getEffectiveCategory(transaction)} />
        </DetailRow>
        <DetailRow label="Account">
          {accountLabels.get(transaction.accountId) ?? "Unknown"}
        </DetailRow>
        {paymentChannel && (
          <DetailRow label="Paid">
            {paymentChannel.charAt(0).toUpperCase() + paymentChannel.slice(1)}
          </DetailRow>
        )}
        <DetailRow label="Status">
          {transaction.pending ? "Pending" : "Posted"}
        </DetailRow>
        {location && <DetailRow label="Location">{location}</DetailRow>}
        <DetailRow label="Notes">{transaction.notes || "None"}</DetailRow>
        <DetailRow label="Tags">
          {transaction.tags.length > 0 ? (
            <span className="flex flex-wrap justify-end gap-1.5">
              {transaction.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-raised px-3 py-0.5 text-sm"
                >
                  {tag}
                </span>
              ))}
            </span>
          ) : (
            "None"
          )}
        </DetailRow>
      </dl>

      {!isManual && (
        <details className="group">
          <summary className="flex min-h-11 w-fit list-none items-center gap-2 text-sm text-muted hover:text-ink [&::-webkit-details-marker]:hidden">
            Bank reference numbers
            <ChevronDown
              aria-hidden="true"
              className="size-4 transition-transform group-open:rotate-180"
            />
          </summary>
          {merchantEntityId && (
            <ReferenceNumber label="Merchant ID" value={merchantEntityId} />
          )}
          <ReferenceNumber
            label="Transaction ID"
            value={transaction.plaidTransactionId}
          />
        </details>
      )}

      <div className="mt-auto flex flex-col gap-3">
        <Button onClick={onEdit}>Edit details</Button>
        {isManual && (
          <Button variant="danger" onClick={onDelete}>
            Delete transaction
          </Button>
        )}
      </div>
    </>
  );
}

function DetailRow({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex justify-between gap-4 py-3.5 text-[15px]">
      <dt className="text-muted">{label}</dt>
      <dd className="min-w-0 text-right wrap-anywhere whitespace-pre-line">
        {children}
      </dd>
    </div>
  );
}
