import { useId, type ComponentProps, type ReactNode } from "react";
import { fieldStyles } from "./fieldStyles";

/** Spread onto the control so its label, hint and error are announced. */
interface ControlProps {
  id: string;
  "aria-invalid"?: true;
  "aria-describedby"?: string;
}

interface FieldProps {
  label: string;
  hint?: string;
  error?: string;
  /** Rendered opposite the label, such as a "Forgot password?" link. */
  action?: ReactNode;
  className?: string;
  children: (control: ControlProps) => ReactNode;
}

/** Label, hint and error around any form control. */
export function Field({
  label,
  hint,
  error,
  action,
  className = "",
  children,
}: FieldProps) {
  const id = useId();
  const messageId = `${id}-message`;
  const message = error || hint;

  return (
    <div
      className={`flex min-w-0 flex-col gap-2 text-left short:gap-1 ${className}`}
    >
      <div className="flex items-center justify-between gap-3 text-sm">
        <label htmlFor={id} className="font-medium">
          {label}
        </label>
        {action}
      </div>
      {children({
        id,
        "aria-invalid": error ? true : undefined,
        "aria-describedby": message ? messageId : undefined,
      })}
      {message && (
        <p
          id={messageId}
          className={`text-[13px] ${error ? "text-danger" : "text-muted"}`}
        >
          {message}
        </p>
      )}
    </div>
  );
}

type FieldOptions = Omit<FieldProps, "children">;

type TextFieldProps = FieldOptions &
  Omit<ComponentProps<"input">, keyof FieldOptions | "id">;

export function TextField({
  label,
  hint,
  error,
  action,
  className,
  ...props
}: TextFieldProps) {
  return (
    <Field {...{ label, hint, error, action, className }}>
      {(control) => (
        <input
          {...control}
          {...props}
          className={`h-13 short:h-11 ${fieldStyles}`}
        />
      )}
    </Field>
  );
}

type TextAreaFieldProps = FieldOptions &
  Omit<ComponentProps<"textarea">, keyof FieldOptions | "id">;

export function TextAreaField({
  label,
  hint,
  error,
  action,
  className,
  ...props
}: TextAreaFieldProps) {
  return (
    <Field {...{ label, hint, error, action, className }}>
      {(control) => (
        <textarea
          {...control}
          {...props}
          className={`resize-none py-3.5 ${fieldStyles}`}
        />
      )}
    </Field>
  );
}
