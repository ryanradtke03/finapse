import { useState } from "react";
import {
  useDeleteTransaction,
  useTransaction,
} from "../../hooks/useTransactions";
import { getMerchantName } from "../../lib/transactions";
import { ConfirmDialog } from "../ui/ConfirmDialog";
import { Dialog } from "../ui/Dialog";
import { ErrorState, ListSkeleton } from "../ui/PageState";
import { TransactionAmount } from "./TransactionAmount";
import { TransactionDetails } from "./TransactionDetails";
import { TransactionEditForm } from "./TransactionEditForm";

interface TransactionDetailDialogProps {
  transactionId: string;
  onClose: () => void;
}

/** One transaction: details first, then editing or deleting it. */
export function TransactionDetailDialog({
  transactionId,
  onClose,
}: TransactionDetailDialogProps) {
  const { data: transaction, isError, refetch } = useTransaction(transactionId);
  const deleteTransaction = useDeleteTransaction();
  const [editing, setEditing] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const handleDelete = async () => {
    await deleteTransaction.mutateAsync(transactionId);
    onClose();
  };

  return (
    <>
      <Dialog
        title={transaction ? getMerchantName(transaction) : "Transaction"}
        placement="side"
        onClose={onClose}
      >
        {transaction ? (
          <>
            <TransactionAmount
              amount={Number(transaction.amount)}
              className="font-display text-[clamp(2.75rem,16vw,4rem)] md:text-[68px]"
            />
            {editing ? (
              <TransactionEditForm
                transaction={transaction}
                onDone={() => setEditing(false)}
              />
            ) : (
              <TransactionDetails
                transaction={transaction}
                onEdit={() => setEditing(true)}
                onDelete={() => setConfirmingDelete(true)}
              />
            )}
          </>
        ) : isError ? (
          <ErrorState
            title="We couldn't load this transaction"
            onRetry={() => void refetch()}
          />
        ) : (
          <ListSkeleton rows={7} />
        )}
      </Dialog>

      {confirmingDelete && (
        <ConfirmDialog
          title="Delete transaction?"
          description="It will be removed from your totals and budgets. This can't be undone."
          confirmLabel="Delete"
          pendingLabel="Deleting…"
          onConfirm={handleDelete}
          onClose={() => setConfirmingDelete(false)}
        />
      )}
    </>
  );
}
