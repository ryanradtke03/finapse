import { useState } from "react";
import { Navigate } from "react-router-dom";
import { AuthPrompt } from "../components/auth/AuthPrompt";
import { ForgotPasswordForm } from "../components/auth/ForgotPasswordForm";
import { AuthLayout } from "../components/layout/AuthLayout";
import { ButtonLink } from "../components/ui/Button";
import { DEMO_MODE } from "../lib/config";

export default function ForgotPassword() {
  const [sent, setSent] = useState(false);

  if (DEMO_MODE) return <Navigate to="/login" replace />;

  if (sent) {
    return (
      <AuthLayout
        title="Check your email"
        description="If an account exists for that email, a reset link is on its way."
      >
        <title>Check your email | Finapse</title>
        <ButtonLink to="/login">Back to log in</ButtonLink>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Reset your password"
      description="Enter your email and we'll send you a link to set a new one."
    >
      <title>Reset your password | Finapse</title>
      <ForgotPasswordForm onSent={() => setSent(true)} />
      <AuthPrompt question="Remembered it?" linkLabel="Log in" to="/login" />
    </AuthLayout>
  );
}
