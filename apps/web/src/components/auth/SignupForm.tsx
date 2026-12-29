import { login, register } from "../../api/auth";
import { useAuth } from "../../context/AuthContext";
import { useZodForm } from "../../hooks/useZodForm";
import { signupSchema } from "../../schemas/auth";
import { Button } from "../ui/Button";
import { TextField } from "../ui/Field";
import { FormMessage } from "../ui/FormMessage";
import { GoogleSignIn } from "./GoogleSignIn";

export function SignupForm() {
  const { login: setSession } = useAuth();
  const { field, formError, pending, handleSubmit } = useZodForm({
    schema: signupSchema,
    initialValues: { fullName: "", email: "", password: "" },
    onSubmit: async ({ fullName, email, password }) => {
      await register(email, password, fullName);
      // Registering doesn't start a session, so log in with the new account.
      const { user } = await login(email, password);
      setSession(user);
    },
  });

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      className="flex w-full flex-col gap-4.5 short:gap-3"
    >
      <TextField label="Full name" autoComplete="name" {...field("fullName")} />
      <TextField
        label="Email"
        type="email"
        autoComplete="email"
        {...field("email")}
      />
      <TextField
        label="Password"
        type="password"
        autoComplete="new-password"
        hint="At least 8 characters."
        {...field("password")}
      />
      <FormMessage message={formError} />
      <Button type="submit" disabled={pending}>
        {pending ? "Creating account…" : "Create account"}
      </Button>
      <GoogleSignIn />
    </form>
  );
}
