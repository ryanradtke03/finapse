import { useItems } from "../../hooks/useItems";
import { ButtonLink } from "../ui/Button";
import { Dialog } from "../ui/Dialog";
import { EmptyState, ErrorState, ListSkeleton } from "../ui/PageState";
import { TransactionCreateForm } from "./TransactionCreateForm";

interface TransactionCreateDialogProps {
  onClose: () => void;
}

export function TransactionCreateDialog({
  onClose,
}: TransactionCreateDialogProps) {
  const { data: items, isError, refetch } = useItems();
  const hasAccounts = items?.some((item) => item.accounts.length > 0);

  return (
    <Dialog title="Add transaction" onClose={onClose}>
      {hasAccounts ? (
        <TransactionCreateForm onDone={onClose} />
      ) : items ? (
        <EmptyState
          title="Connect a bank first"
          description="Every transaction belongs to an account, and you don't have one yet."
          action={<ButtonLink to="/accounts">Go to accounts</ButtonLink>}
        />
      ) : isError ? (
        <ErrorState
          title="We couldn't load your accounts"
          onRetry={() => void refetch()}
        />
      ) : (
        <ListSkeleton />
      )}
    </Dialog>
  );
}
