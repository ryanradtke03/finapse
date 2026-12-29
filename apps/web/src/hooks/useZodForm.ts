import { useState, type ChangeEvent, type FormEvent } from "react";
import type { z } from "zod";
import { getErrorMessage } from "../lib/errors";

type Values = Record<string, string>;
type FieldErrors<T> = Partial<Record<keyof T, string>>;

interface ZodFormOptions<T extends Values> {
  schema: z.ZodType<T, T>;
  initialValues: T;
  /** Receives the parsed values. Anything it throws becomes `formError`. */
  onSubmit: (values: T) => Promise<void>;
  /** Shown before the first submit, such as an error from a redirect. */
  initialError?: string;
}

/** State, validation and submission for a form of text inputs. */
export function useZodForm<T extends Values>({
  schema,
  initialValues,
  onSubmit,
  initialError = "",
}: ZodFormOptions<T>) {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState<FieldErrors<T>>({});
  const [formError, setFormError] = useState(initialError);
  const [pending, setPending] = useState(false);

  const getFieldErrors = (candidate: T): FieldErrors<T> => {
    const found: FieldErrors<T> = {};
    for (const issue of schema.safeParse(candidate).error?.issues ?? []) {
      const name = issue.path[0] as keyof T;
      found[name] ??= issue.message;
    }
    return found;
  };

  const validateField = (name: keyof T, candidate: T) =>
    setErrors((current) => ({
      ...current,
      [name]: getFieldErrors(candidate)[name],
    }));

  /** Runs any action with this form's pending and error state. */
  const run = async (action: () => Promise<void>) => {
    setFormError("");
    setPending(true);
    try {
      await action();
    } catch (err) {
      setFormError(getErrorMessage(err));
    } finally {
      setPending(false);
    }
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (pending) return;

    const result = schema.safeParse(values);
    if (!result.success) {
      const found = getFieldErrors(values);
      setErrors(found);
      const firstInvalid = Object.keys(values).find((name) => found[name]);
      const input =
        firstInvalid && e.currentTarget.elements.namedItem(firstInvalid);
      if (input instanceof HTMLElement) input.focus();
      return;
    }

    setErrors({});
    await run(() => onSubmit(result.data));
  };

  /** Spread onto the matching TextField. */
  const field = (name: keyof T & string) => ({
    name,
    value: values[name],
    error: errors[name],
    onChange: (e: ChangeEvent<HTMLInputElement>) => {
      const next = { ...values, [name]: e.target.value };
      setValues(next);
      if (errors[name]) validateField(name, next);
    },
    // Tabbing past an empty field isn't a mistake yet; submitting it is.
    onBlur: () => {
      if (values[name]) validateField(name, values);
    },
  });

  const reset = () => {
    setValues(initialValues);
    setErrors({});
  };

  return { values, formError, pending, field, handleSubmit, run, reset };
}
