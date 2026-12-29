import { useEffect } from "react";
import { Navigate, useSearchParams } from "react-router-dom";
import { AuthPrompt } from "../components/auth/AuthPrompt";
import { LoginForm } from "../components/auth/LoginForm";
import { AuthLayout } from "../components/layout/AuthLayout";
import { useAuth } from "../context/AuthContext";
import { DEMO_MODE } from "../lib/config";

const GOOGLE_FAILED = "Google sign-in failed. Please try again.";

/** Reasons the API sends back as `?authError=` after a Google sign-in. */
const AUTH_ERRORS: Record<string, string> = {
  account_exists:
    "An account with this email already exists. Log in with your password.",
  google_failed: GOOGLE_FAILED,
};

export default function Login() {
  const { user, loading } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const authError = searchParams.get("authError");

  // The form has read the error by now. Drop it from the URL so a refresh
  // doesn't bring it back.
  useEffect(() => {
    if (authError) setSearchParams({}, { replace: true });
  }, [authError, setSearchParams]);

  // Also where a successful login leaves from.
  if (user) return <Navigate to="/dashboard" replace />;

  return (
    <AuthLayout title="Welcome back">
      <title>Log in | Finapse</title>
      <LoginForm
        initialError={
          authError ? (AUTH_ERRORS[authError] ?? GOOGLE_FAILED) : undefined
        }
        startDemo={!loading && searchParams.get("demo") === "1"}
      />
      {!DEMO_MODE && (
        <AuthPrompt
          question="New to Finapse?"
          linkLabel="Create an account"
          to="/signup"
        />
      )}
    </AuthLayout>
  );
}
