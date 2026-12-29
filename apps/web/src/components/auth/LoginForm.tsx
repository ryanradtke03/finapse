import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { login } from "../../api/auth";
import { useAuth } from "../../context/AuthContext";
import { useDemoLogin } from "../../hooks/useDemoLogin";
import { useZodForm } from "../../hooks/useZodForm";
import { DEMO_MODE } from "../../lib/config";
import { loginSchema } from "../../schemas/auth";
import { Button } from "../ui/Button";
import { TextField } from "../ui/Field";
import { FormMessage } from "../ui/FormMessage";
import { GoogleSignIn } from "./GoogleSignIn";

interface LoginFormProps {
  initialError?: string;
  /** Sign in to the demo account right away. */
  startDemo: boolean;
}

export function LoginForm({ initialError, startDemo }: LoginFormProps) {
  const { login: setSession } = useAuth();
  const demoLogin = useDemoLogin();
  const demoStarted = useRef(false);

  const { field, formError, pending, handleSubmit, run } = useZodForm({
    schema: loginSchema,
    initialValues: { email: "", password: "" },
    initialError,
    onSubmit: async ({ email, password }) => {
      const { user } = await login(email, password);
      setSession(user);
    },
  });

  useEffect(() => {
    // The ref keeps this to one request, even when effects run twice.
    if (!startDemo || demoStarted.current) return;
    demoStarted.current = true;
    void run(demoLogin);
  }, [startDemo, run, demoLogin]);

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      className="flex w-full flex-col gap-4.5 short:gap-3"
    >
      <TextField
        label="Email"
        type="email"
        autoComplete="email"
        {...field("email")}
      />
      <TextField
        label="Password"
        type="password"
        autoComplete="current-password"
        // Password reset is disabled on the shared demo account.
        action={
          !DEMO_MODE && (
            <Link
              to="/forgot-password"
              className="-my-3 inline-flex min-h-11 items-center text-accent hover:text-accent-hover"
            >
              Forgot password?
            </Link>
          )
        }
        {...field("password")}
      />
      <FormMessage message={formError} />
      <Button type="submit" disabled={pending}>
        {pending ? "Logging in…" : "Log in"}
      </Button>
      {/* Google is a signup path too, so it's hidden in demo mode. */}
      {!DEMO_MODE && <GoogleSignIn />}
      <Button
        variant="secondary"
        disabled={pending}
        onClick={() => run(demoLogin)}
      >
        Try the demo, no signup
      </Button>
    </form>
  );
}
