import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { deleteUserAccount } from "../../api/auth";
import { useAuth } from "../../context/AuthContext";
import { getErrorMessage } from "../../lib/errors";
import { Button } from "../ui/Button";
import { Dialog } from "../ui/Dialog";
import { TextField } from "../ui/Field";
import { FormMessage } from "../ui/FormMessage";

interface DeleteAccountDialogProps {
  email: string;
  onClose: () => void;
}

/** Deletes the account once the person has typed their email. */
export function DeleteAccountDialog({
  email,
  onClose,
}: DeleteAccountDialogProps) {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [typedEmail, setTypedEmail] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  const confirmed = typedEmail.trim().toLowerCase() === email.toLowerCase();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!confirmed || pending) return;
    setPending(true);
    setError("");
    try {
      await deleteUserAccount();
    } catch (err) {
      setError(getErrorMessage(err));
      setPending(false);
      return;
    }
    // Leave first: logging out on a protected page redirects to the login page.
    navigate("/");
    await logout();
  };

  return (
    <Dialog
      title="Delete account"
      onClose={() => {
        if (!pending) onClose();
      }}
    >
      <p className="leading-relaxed text-soft">
        This removes your banks, transactions, and budgets. It can't be undone.
      </p>
      <form
        noValidate
        onSubmit={handleSubmit}
        className="flex flex-col gap-5 md:gap-6"
      >
        <TextField
          label="Type your email to confirm"
          hint={email}
          type="email"
          autoComplete="off"
          autoFocus
          disabled={pending}
          value={typedEmail}
          onChange={(e) => setTypedEmail(e.target.value)}
        />
        <FormMessage message={error} />
        <div className="flex gap-3">
          <Button
            variant="secondary"
            className="flex-1"
            disabled={pending}
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="danger"
            className="flex-1"
            disabled={!confirmed || pending}
          >
            {pending ? "Deleting…" : "Delete account"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
