import { resetPassword } from "../../api/auth";
import { useZodForm } from "../../hooks/useZodForm";
import { resetPasswordSchema } from "../../schemas/auth";
import { Button } from "../ui/Button";
import { TextField } from "../ui/Field";
import { FormMessage } from "../ui/FormMessage";

interface ResetPasswordFormProps {
  token: string;
  onDone: () => void;
}

export function ResetPasswordForm({ token, onDone }: ResetPasswordFormProps) {
  const { field, formError, pending, handleSubmit } = useZodForm({
    schema: resetPasswordSchema,
    initialValues: { newPassword: "", confirmPassword: "" },
    onSubmit: async ({ newPassword }) => {
      await resetPassword(token, newPassword);
      onDone();
    },
  });

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      className="flex w-full flex-col gap-6 md:gap-7"
    >
      <TextField
        label="New password"
        type="password"
        autoComplete="new-password"
        hint="Use at least 8 characters."
        {...field("newPassword")}
      />
      <TextField
        label="Confirm new password"
        type="password"
        autoComplete="new-password"
        {...field("confirmPassword")}
      />
      <FormMessage message={formError} />
      <Button type="submit" disabled={pending}>
        {pending ? "Updating…" : "Update password"}
      </Button>
    </form>
  );
}
