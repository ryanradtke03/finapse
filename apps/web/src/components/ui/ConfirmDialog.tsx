import { useState } from "react";
import { getErrorMessage } from "../../lib/errors";
import { Button } from "./Button";
import type { ButtonVariant } from "./buttonStyles";
import { Dialog } from "./Dialog";

interface ConfirmDialogProps {
  title: string;
  description: string;
  /** Names the action, such as "Remove bank". */
  confirmLabel: string;
  /** Shown while the action runs, such as "Removing…". */
  pendingLabel: string;
  /** Defaults to danger. Use primary when nothing is lost. */
  confirmVariant?: ButtonVariant;
  onConfirm: () => Promise<unknown>;
  onClose: () => void;
}

/** Asks before something that can't be undone, then closes when it's done. */
export function ConfirmDialog({
  title,
  description,
  confirmLabel,
  pendingLabel,
  confirmVariant = "danger",
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  const handleConfirm = async () => {
    setPending(true);
    setError("");
    try {
      await onConfirm();
      onClose();
    } catch (err) {
      setError(getErrorMessage(err));
      setPending(false);
    }
  };

  return (
    <Dialog title={title} onClose={onClose}>
      <p className="leading-relaxed text-soft">{description}</p>
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      <div className="flex gap-3">
        <Button variant="secondary" className="flex-1" onClick={onClose}>
          Cancel
        </Button>
        <Button
          variant={confirmVariant}
          className="flex-1"
          disabled={pending}
          onClick={handleConfirm}
        >
          {pending ? pendingLabel : confirmLabel}
        </Button>
      </div>
    </Dialog>
  );
}
