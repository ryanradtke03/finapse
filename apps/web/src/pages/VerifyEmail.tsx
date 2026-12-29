import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { verifyEmail } from "../api/auth";
import { AuthLayout } from "../components/layout/AuthLayout";
import { ButtonLink } from "../components/ui/Button";
import { useAuth } from "../context/AuthContext";
import { getErrorMessage } from "../lib/errors";

type Status = "verifying" | "success" | "failed";

export default function VerifyEmail() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");
  const { user, refresh } = useAuth();
  const submitted = useRef(false);

  const [status, setStatus] = useState<Status>(token ? "verifying" : "failed");
  const [error, setError] = useState(
    token ? "" : "This verification link is missing its token.",
  );

  useEffect(() => {
    // The token works once, so a second request would report a false failure.
    if (!token || submitted.current) return;
    submitted.current = true;

    verifyEmail(token)
      .then(() => {
        setStatus("success");
        return refresh(); // Hides the "verify your email" banner.
      })
      .catch((err: unknown) => {
        setError(getErrorMessage(err));
        setStatus("failed");
      });
  }, [token, refresh]);

  const nextStep = user ? (
    <ButtonLink to="/dashboard">Go to dashboard</ButtonLink>
  ) : (
    <ButtonLink to="/login">Log in</ButtonLink>
  );

  if (status === "verifying") {
    return (
      <AuthLayout
        title="Verifying your email"
        description={<span role="status">This only takes a moment.</span>}
      >
        <title>Verifying your email | Finapse</title>
      </AuthLayout>
    );
  }

  if (status === "failed") {
    return (
      <AuthLayout
        title="We couldn't verify your email"
        description={
          <span role="alert">
            {error} You can send a new link from your dashboard.
          </span>
        }
      >
        <title>Email not verified | Finapse</title>
        {nextStep}
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title={
        <>
          Your email is <span className="text-accent">verified</span>
        </>
      }
      description="You can now connect a bank."
    >
      <title>Email verified | Finapse</title>
      {nextStep}
    </AuthLayout>
  );
}
