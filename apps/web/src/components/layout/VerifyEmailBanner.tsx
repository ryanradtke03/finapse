import { useState } from "react";
import { resendVerification } from "../../api/auth";
import { useAuth } from "../../context/AuthContext";
import { Button } from "../ui/Button";

type Status = "idle" | "sending" | "sent" | "failed";

/** Shown to signed-in people who haven't verified their email yet. */
export function VerifyEmailBanner() {
  const { user, refresh } = useAuth();
  const [status, setStatus] = useState<Status>("idle");

  if (!user || user.emailVerified) return null;

  const handleResend = async () => {
    setStatus("sending");
    try {
      const { sent } = await resendVerification();
      // Not sent means the email is already verified and this banner is stale.
      // Refreshing the user hides it.
      if (!sent) await refresh();
      setStatus("sent");
    } catch {
      setStatus("failed");
    }
  };

  return (
    <div
      role="status"
      className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 bg-warning-soft px-5 py-4 text-sm lg:mb-4 lg:rounded-card-lg lg:px-7"
    >
      <p className="min-w-0 flex-1 basis-60 leading-relaxed">
        {status === "sent"
          ? "Sent. Check your inbox for the link."
          : status === "failed"
            ? "We couldn't send the email. Please try again."
            : "Verify your email to connect a bank. The link is in your inbox."}
      </p>
      {status !== "sent" && (
        <Button
          variant="secondary"
          size="sm"
          disabled={status === "sending"}
          onClick={handleResend}
        >
          {status === "sending" ? "Sending…" : "Send it again"}
        </Button>
      )}
    </div>
  );
}
