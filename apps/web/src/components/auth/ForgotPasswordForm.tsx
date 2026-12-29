import { forgotPassword } from "../../api/auth";
import { useZodForm } from "../../hooks/useZodForm";
import { forgotPasswordSchema } from "../../schemas/auth";
import { Button } from "../ui/Button";
import { TextField } from "../ui/Field";
import { FormMessage } from "../ui/FormMessage";

export function ForgotPasswordForm({ onSent }: { onSent: () => void }) {
  const { field, formError, pending, handleSubmit } = useZodForm({
    schema: forgotPasswordSchema,
    initialValues: { email: "" },
    onSubmit: async ({ email }) => {
      await forgotPassword(email);
      onSent();
    },
  });

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      className="flex w-full flex-col gap-6 md:gap-7"
    >
      <TextField
        label="Email"
        type="email"
        autoComplete="email"
        {...field("email")}
      />
      <FormMessage message={formError} />
      <Button type="submit" disabled={pending}>
        {pending ? "Sending…" : "Send reset link"}
      </Button>
    </form>
  );
}
