import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { AuthPrompt } from "../components/auth/AuthPrompt";
import { ResetPasswordForm } from "../components/auth/ResetPasswordForm";
import { AuthLayout } from "../components/layout/AuthLayout";
import { ButtonLink } from "../components/ui/Button";

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");
  const [done, setDone] = useState(false);

  if (done) {
    return (
      <AuthLayout
        title="Password updated"
        description="You can now log in with your new password."
      >
        <title>Password updated | Finapse</title>
        <ButtonLink to="/login">Log in</ButtonLink>
      </AuthLayout>
    );
  }

  if (!token) {
    return (
      <AuthLayout
        title="This link is incomplete"
        description="This reset link is missing its token. Open the full link from your email, or get a new one."
      >
        <title>Set a new password | Finapse</title>
        <ButtonLink to="/forgot-password">Get a new link</ButtonLink>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Set a new password">
      <title>Set a new password | Finapse</title>
      <ResetPasswordForm token={token} onDone={() => setDone(true)} />
      <AuthPrompt
        question="Link expired?"
        linkLabel="Get a new one"
        to="/forgot-password"
      />
    </AuthLayout>
  );
}
