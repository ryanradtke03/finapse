import { Navigate } from "react-router-dom";
import { AuthPrompt } from "../components/auth/AuthPrompt";
import { SignupForm } from "../components/auth/SignupForm";
import { AuthLayout } from "../components/layout/AuthLayout";
import { useAuth } from "../context/AuthContext";
import { DEMO_MODE } from "../lib/config";

export default function Signup() {
  const { user } = useAuth();

  // Also where a successful signup leaves from.
  if (user) return <Navigate to="/dashboard" replace />;
  if (DEMO_MODE) return <Navigate to="/login" replace />;

  return (
    <AuthLayout
      title="Create your account"
      description="Free to start, no credit card needed."
    >
      <title>Sign up | Finapse</title>
      <SignupForm />
      <AuthPrompt
        question="Already have an account?"
        linkLabel="Log in"
        to="/login"
      />
    </AuthLayout>
  );
}
