import { useAccounts } from "../../hooks/useAccounts";
import { Button, ButtonLink } from "../ui/Button";
import { EmptyState } from "../ui/PageState";

interface TransactionsEmptyProps {
  hasActiveFilters: boolean;
  onClearFilters: () => void;
  onAdd: () => void;
}

/** Nothing matches the filters, or there is nothing at all yet. */
export function TransactionsEmpty({
  hasActiveFilters,
  onClearFilters,
  onAdd,
}: TransactionsEmptyProps) {
  const { accounts } = useAccounts();

  if (hasActiveFilters) {
    return (
      <EmptyState
        title="No transactions match"
        description="Try a different search, or clear the filters to see everything."
        action={
          <Button variant="secondary" onClick={onClearFilters}>
            Clear filters
          </Button>
        }
      />
    );
  }

  if (accounts.length > 0) {
    return (
      <EmptyState
        title="No transactions yet"
        description="They show up here after your bank syncs. You can also add one yourself."
        action={<Button onClick={onAdd}>Add transaction</Button>}
      />
    );
  }

  return (
    <EmptyState
      title="No transactions yet"
      description="Connect a bank and your transactions will show up here."
      action={<ButtonLink to="/accounts">Connect a bank</ButtonLink>}
    />
  );
}
