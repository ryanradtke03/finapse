import { useState } from "react";
import { changePassword } from "../../api/auth";
import { useZodForm } from "../../hooks/useZodForm";
import { changePasswordSchema } from "../../schemas/auth";
import { Button } from "../ui/Button";
import { TextField } from "../ui/Field";
import { FormMessage } from "../ui/FormMessage";

export function ChangePasswordForm() {
  const [updated, setUpdated] = useState(false);

  const { values, field, formError, pending, handleSubmit, reset } = useZodForm(
    {
      schema: changePasswordSchema,
      initialValues: {
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      },
      onSubmit: async ({ currentPassword, newPassword }) => {
        await changePassword(currentPassword, newPassword);
        reset();
        setUpdated(true);
      },
    },
  );
  const untouched = Object.values(values).every((value) => !value);

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      className="flex w-full flex-col gap-5 md:items-start"
    >
      <TextField
        label="Current password"
        type="password"
        autoComplete="current-password"
        className="w-full"
        {...field("currentPassword")}
      />
      <TextField
        label="New password"
        type="password"
        autoComplete="new-password"
        className="w-full"
        {...field("newPassword")}
      />
      <TextField
        label="Confirm new password"
        type="password"
        autoComplete="new-password"
        className="w-full"
        {...field("confirmPassword")}
      />
      <FormMessage message={formError} />
      {updated && untouched && (
        <FormMessage tone="success" message="Password updated." />
      )}
      <Button type="submit" variant="secondary" disabled={pending}>
        {pending ? "Updating…" : "Update password"}
      </Button>
    </form>
  );
}
