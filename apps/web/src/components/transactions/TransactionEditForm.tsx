import type { Transaction } from "@finapse/types";
import { useState, type FormEvent } from "react";
import type { TransactionPatch } from "../../api/transactions";
import { useCustomCategoryOptions } from "../../hooks/useCategoryOptions";
import { useUpdateTransaction } from "../../hooks/useTransactions";
import { getErrorMessage } from "../../lib/errors";
import { formatTags, parseTags } from "../../lib/tags";
import {
  getEffectiveCategory,
  TRANSACTION_CATEGORY_OPTIONS,
} from "../../lib/transactionCategories";
import { getMerchantName } from "../../lib/transactions";
import { Button } from "../ui/Button";
import { CategorySelect } from "../ui/CategorySelect";
import { Field, TextAreaField, TextField } from "../ui/Field";

interface TransactionEditFormProps {
  transaction: Transaction;
  /** Called after a save and on cancel. */
  onDone: () => void;
}

/** Category, notes and tags. The rest comes from the bank and can't change. */
export function TransactionEditForm({
  transaction,
  onDone,
}: TransactionEditFormProps) {
  const initialCategory = getEffectiveCategory(transaction);
  const [category, setCategory] = useState(initialCategory);
  const [notes, setNotes] = useState(transaction.notes ?? "");
  const [tags, setTags] = useState(formatTags(transaction.tags));
  const [applyToMerchant, setApplyToMerchant] = useState(false);
  const [categoryError, setCategoryError] = useState("");
  const customOptions = useCustomCategoryOptions();
  const update = useUpdateTransaction();

  const categoryChanged = category !== initialCategory;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!category) {
      setCategoryError("Choose a category");
      return;
    }

    // Send only what changed: saving a category marks it as set by hand.
    const patch: TransactionPatch = {};
    if (categoryChanged) {
      patch.category = category;
      if (applyToMerchant) patch.applyToMerchant = "all";
    }
    const nextNotes = notes.trim() || null;
    if (nextNotes !== (transaction.notes || null)) patch.notes = nextNotes;
    const nextTags = parseTags(tags);
    if (formatTags(nextTags) !== formatTags(transaction.tags)) {
      patch.tags = nextTags;
    }

    if (Object.keys(patch).length === 0) {
      onDone();
      return;
    }
    update.mutate({ id: transaction.id, patch }, { onSuccess: onDone });
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="flex flex-1 flex-col gap-5"
    >
      <Field label="Category" error={categoryError}>
        {(control) => (
          <CategorySelect
            {...control}
            value={category}
            onChange={(value) => {
              setCategory(value);
              setCategoryError("");
            }}
            options={TRANSACTION_CATEGORY_OPTIONS}
            customOptions={customOptions}
          />
        )}
      </Field>
      {categoryChanged && (
        <label className="flex min-h-11 items-start gap-3 text-sm leading-relaxed text-soft">
          <input
            type="checkbox"
            checked={applyToMerchant}
            onChange={(e) => setApplyToMerchant(e.target.checked)}
            className="mt-0.5 size-4.5 shrink-0 accent-accent"
          />
          <span className="min-w-0 wrap-anywhere">
            Apply to all transactions from {getMerchantName(transaction)}, past
            and future
          </span>
        </label>
      )}
      <TextAreaField
        label="Notes"
        rows={3}
        placeholder="Add a note"
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
      />
      <TextField
        label="Tags"
        hint="Separate tags with commas"
        placeholder="For example, work, reimbursable"
        value={tags}
        onChange={(e) => setTags(e.target.value)}
      />
      {update.error && (
        <p role="alert" className="text-sm text-danger">
          {getErrorMessage(update.error)}
        </p>
      )}
      <div className="mt-auto flex gap-3 pt-2">
        <Button
          variant="secondary"
          className="flex-1"
          disabled={update.isPending}
          onClick={onDone}
        >
          Cancel
        </Button>
        <Button type="submit" className="flex-1" disabled={update.isPending}>
          {update.isPending ? "Saving…" : "Save"}
        </Button>
      </div>
    </form>
  );
}
