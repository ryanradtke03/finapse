import { X } from "lucide-react";
import { useId, useRef, type ReactNode } from "react";
import { useModalDialog } from "../../hooks/useModalDialog";
import { IconButton } from "./IconButton";

interface DialogProps {
  title: string;
  onClose: () => void;
  /** On desktop: centered, or attached to the right edge. */
  placement?: "center" | "side";
  children: ReactNode;
}

const PLACEMENTS = {
  center:
    "md:m-auto md:max-h-[90dvh] md:max-w-[520px] md:rounded-panel-lg md:p-9",
  side: "md:my-3 md:mr-3 md:ml-auto md:h-[calc(100dvh-1.5rem)] md:max-h-none md:max-w-[480px] md:rounded-panel-lg md:p-9 md:[--dialog-from:48px_0]",
};

/**
 * Modal built on the native `<dialog>`, which provides the focus trap, Escape
 * and an inert page behind it. On phones it is always a bottom sheet.
 *
 * Mounted means open: render it conditionally. That also resets any form state
 * inside it each time it opens.
 */
export function Dialog({
  title,
  onClose,
  placement = "center",
  children,
}: DialogProps) {
  const modal = useModalDialog(onClose);
  const pressedBackdrop = useRef(false);
  const titleId = useId();

  return (
    <dialog
      {...modal}
      aria-labelledby={titleId}
      // Only a press that both starts and ends on the backdrop closes, so
      // dragging a text selection out of an input doesn't.
      onPointerDown={(e) => {
        pressedBackdrop.current = isOnBackdrop(e);
      }}
      onClick={(e) => {
        if (pressedBackdrop.current && isOnBackdrop(e)) onClose();
      }}
      className={`mx-0 mt-auto mb-0 max-h-[92dvh] w-full max-w-none flex-col gap-5 overflow-y-auto overscroll-contain rounded-t-hero bg-sheet p-5 pb-[max(1.75rem,env(safe-area-inset-bottom))] text-ink backdrop:bg-black/70 open:flex md:gap-6 ${PLACEMENTS[placement]}`}
    >
      <header className="flex items-center justify-between gap-3">
        <h2
          id={titleId}
          className="min-w-0 font-heading text-2xl break-words md:text-[28px]"
        >
          {title}
        </h2>
        <IconButton label="Close" variant="filled" onClick={onClose}>
          <X className="size-4.5" />
        </IconButton>
      </header>
      {children}
    </dialog>
  );
}

/** The backdrop belongs to the dialog element, so compare against its box. */
function isOnBackdrop(e: React.MouseEvent<HTMLDialogElement>): boolean {
  if (e.target !== e.currentTarget) return false;
  const box = e.currentTarget.getBoundingClientRect();
  return (
    e.clientX < box.left ||
    e.clientX > box.right ||
    e.clientY < box.top ||
    e.clientY > box.bottom
  );
}
