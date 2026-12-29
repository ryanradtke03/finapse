import { Plus } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useAccounts } from "../../hooks/useAccounts";
import { useCustomCategoryOptions } from "../../hooks/useCategoryOptions";
import { useCreateTransaction } from "../../hooks/useTransactions";
import { todayISO } from "../../lib/dateRanges";
import { getErrorMessage } from "../../lib/errors";
import { parseTags } from "../../lib/tags";
import { TRANSACTION_CATEGORY_OPTIONS } from "../../lib/transactionCategories";
import { Button } from "../ui/Button";
import { CategorySelect } from "../ui/CategorySelect";
import { Field, TextAreaField, TextField } from "../ui/Field";
import { SegmentedControl } from "../ui/SegmentedControl";
import { Select } from "../ui/Select";

type Direction = "out" | "in";

const DIRECTIONS: { value: Direction; label: string }[] = [
  { value: "out", label: "Money out" },
  { value: "in", label: "Money in" },
];

interface TransactionCreateFormProps {
  /** Called after a save and on cancel. */
  onDone: () => void;
}

export function TransactionCreateForm({ onDone }: TransactionCreateFormProps) {
  const { accountOptions } = useAccounts();
  const customOptions = useCustomCategoryOptions();
  const create = useCreateTransaction();
  const formRef = useRef<HTMLFormElement>(null);

  const [direction, setDirection] = useState<Direction>("out");
  const [showExtras, setShowExtras] = useState(false);
  const [values, setValues] = useState({
    amount: "",
    date: todayISO(),
    name: "",
    category: "",
    accountId: accountOptions.length === 1 ? accountOptions[0].value : "",
    notes: "",
    tags: "",
  });
  const [errors, setErrors] = useState<Partial<typeof values>>({});

  const setValue = (key: keyof typeof values, value: string) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  // After a failed submit, take the person to the first field to fix.
  const [failedSubmits, setFailedSubmits] = useState(0);
  useEffect(() => {
    if (failedSubmits === 0) return;
    formRef.current?.querySelector<HTMLElement>("[aria-invalid]")?.focus();
  }, [failedSubmits]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();

    // Rounded first, so $0.001 doesn't pass as more than zero.
    const amount = Number(Number(values.amount).toFixed(2));
    const name = values.name.trim();
    const nextErrors: typeof errors = {};
    if (!(amount > 0)) nextErrors.amount = "Enter an amount above $0";
    if (!values.date) nextErrors.date = "Choose a date";
    if (!name) nextErrors.name = "Enter a description";
    if (!values.category) nextErrors.category = "Choose a category";
    if (!values.accountId) nextErrors.accountId = "Choose an account";

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setFailedSubmits((count) => count + 1);
      return;
    }

    create.mutate(
      {
        accountId: values.accountId,
        amount: direction === "in" ? -amount : amount,
        date: values.date,
        name,
        category: values.category,
        notes: values.notes.trim() || null,
        tags: parseTags(values.tags),
      },
      { onSuccess: onDone },
    );
  };

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      noValidate
      className="flex flex-col gap-5 md:gap-6"
    >
      <SegmentedControl
        label="Direction"
        value={direction}
        options={DIRECTIONS}
        onChange={setDirection}
      />

      <div className="grid gap-3 min-[360px]:grid-cols-2">
        <TextField
          label="Amount"
          type="number"
          inputMode="decimal"
          min="0"
          step="0.01"
          placeholder="$0.00"
          value={values.amount}
          onChange={(e) => setValue("amount", e.target.value)}
          error={errors.amount}
        />
        <TextField
          label="Date"
          type="date"
          value={values.date}
          onChange={(e) => setValue("date", e.target.value)}
          error={errors.date}
        />
      </div>

      <TextField
        label="Description"
        placeholder="For example, Farmers market"
        value={values.name}
        onChange={(e) => setValue("name", e.target.value)}
        error={errors.name}
      />

      <div className="grid gap-3 min-[360px]:grid-cols-2">
        <Field label="Category" error={errors.category}>
          {(control) => (
            <CategorySelect
              {...control}
              value={values.category}
              onChange={(value) => setValue("category", value)}
              options={TRANSACTION_CATEGORY_OPTIONS}
              customOptions={customOptions}
              placeholder="Choose"
            />
          )}
        </Field>
        <Field label="Account" error={errors.accountId}>
          {(control) => (
            <Select
              {...control}
              value={values.accountId}
              onChange={(e) => setValue("accountId", e.target.value)}
            >
              <option value="" disabled>
                Choose
              </option>
              {accountOptions.map(({ value, label }) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          )}
        </Field>
      </div>

      {showExtras ? (
        <>
          <TextAreaField
            label="Notes"
            rows={2}
            autoFocus
            value={values.notes}
            onChange={(e) => setValue("notes", e.target.value)}
          />
          <TextField
            label="Tags"
            hint="Separate tags with commas"
            placeholder="For example, work, reimbursable"
            value={values.tags}
            onChange={(e) => setValue("tags", e.target.value)}
          />
        </>
      ) : (
        <button
          type="button"
          onClick={() => setShowExtras(true)}
          className="flex min-h-11 items-center gap-2 self-start text-sm text-muted hover:text-ink"
        >
          <Plus aria-hidden="true" className="size-4" />
          Add notes or tags
        </button>
      )}

      {create.error && (
        <p role="alert" className="text-sm text-danger">
          {getErrorMessage(create.error)}
        </p>
      )}

      <div className="flex flex-wrap gap-3">
        <Button variant="secondary" className="flex-1" onClick={onDone}>
          Cancel
        </Button>
        <Button
          type="submit"
          className="flex-[1.6]"
          disabled={create.isPending}
        >
          {create.isPending ? "Adding…" : "Add transaction"}
        </Button>
      </div>
    </form>
  );
}
