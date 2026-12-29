import type { Budget } from "@finapse/types";
import { useState, type FormEvent } from "react";
import type { TransactionSummary } from "../../api/transactions";
import {
  useCreateBudget,
  useDeleteBudget,
  useUpdateBudget,
} from "../../hooks/useBudgets";
import { useCustomCategoryOptions } from "../../hooks/useCategoryOptions";
import { BUDGET_CATEGORY_GROUPS } from "../../lib/budgetCategories";
import {
  describeCategorySpending,
  formatLimit,
  getSpentOn,
  parseLimit,
  type Month,
} from "../../lib/budgets";
import { getErrorMessage } from "../../lib/errors";
import { formatMonth } from "../../lib/format";
import { getTransactionCategoryLabel } from "../../lib/transactionCategories";
import { Button } from "../ui/Button";
import { CategorySelect } from "../ui/CategorySelect";
import { ConfirmDialog } from "../ui/ConfirmDialog";
import { Dialog } from "../ui/Dialog";
import { Field, TextField } from "../ui/Field";

interface BudgetDialogProps {
  month: Month;
  /** This month's budgets, to catch a second one for the same category. */
  budgets: Budget[];
  /** This month's spending, for the hint under the limit. */
  byCategory: TransactionSummary["byCategory"];
  /** The budget to edit. Leave out to create one. */
  budget?: Budget;
  /** Category to start from when creating. */
  defaultCategory?: string;
  onClose: () => void;
}

export function BudgetDialog({
  month,
  budgets,
  byCategory,
  budget,
  defaultCategory = "",
  onClose,
}: BudgetDialogProps) {
  const createBudget = useCreateBudget();
  const updateBudget = useUpdateBudget();
  const deleteBudget = useDeleteBudget();
  const customOptions = useCustomCategoryOptions();

  const [category, setCategory] = useState(budget?.category ?? defaultCategory);
  const [limit, setLimit] = useState(
    budget ? formatLimit(Number(budget.limitAmount)) : "",
  );
  const [error, setError] = useState("");
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const saving = createBudget.isPending || updateBudget.isPending;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const amount = parseLimit(limit);

    if (!category) return setError("Choose a category.");
    if (budgets.some((b) => b.category === category && b.id !== budget?.id)) {
      return setError("You already have a budget for this category.");
    }
    if (amount === null) return setError("Enter a limit above $0.");

    const data = { category, limitAmount: amount.toFixed(2) };
    setError("");
    try {
      if (budget) {
        await updateBudget.mutateAsync({ id: budget.id, data });
      } else {
        await createBudget.mutateAsync({
          ...data,
          periodStart: month.startDate,
        });
      }
      onClose();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  if (budget && confirmingDelete) {
    return (
      <ConfirmDialog
        title="Delete this budget?"
        description={`This removes your ${getTransactionCategoryLabel(budget.category)} limit for ${formatMonth(month.startDate)}. Your transactions stay.`}
        confirmLabel="Delete budget"
        pendingLabel="Deleting…"
        onConfirm={async () => {
          await deleteBudget.mutateAsync(budget.id);
          onClose();
        }}
        onClose={() => setConfirmingDelete(false)}
      />
    );
  }

  return (
    <Dialog title={budget ? "Edit budget" : "Create budget"} onClose={onClose}>
      <form
        noValidate
        onSubmit={handleSubmit}
        className="flex flex-col gap-5 md:gap-6"
      >
        <Field label="Category">
          {({ id }) => (
            <CategorySelect
              id={id}
              value={category}
              onChange={setCategory}
              groups={BUDGET_CATEGORY_GROUPS}
              customOptions={customOptions}
            />
          )}
        </Field>
        <TextField
          label="Monthly limit"
          inputMode="decimal"
          autoComplete="off"
          placeholder="$500"
          value={limit}
          onChange={(e) => setLimit(e.target.value)}
        />
        {category && (
          <p className="text-sm leading-relaxed text-muted">
            {describeCategorySpending(
              category,
              getSpentOn(category, byCategory),
              month,
            )}
          </p>
        )}
        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}
        <div className="flex gap-3">
          <Button variant="secondary" className="flex-1" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" className="flex-[1.6]" disabled={saving}>
            {saving ? "Saving…" : budget ? "Save budget" : "Create budget"}
          </Button>
        </div>
      </form>
      {budget && (
        <button
          type="button"
          className="min-h-11 self-center rounded-full px-4 text-sm text-danger hover:bg-danger-soft"
          onClick={() => setConfirmingDelete(true)}
        >
          Delete this budget
        </button>
      )}
    </Dialog>
  );
}
