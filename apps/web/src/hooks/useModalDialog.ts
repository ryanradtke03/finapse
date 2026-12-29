import { useLayoutEffect, useRef, type SyntheticEvent } from "react";

type DialogEvent = SyntheticEvent<HTMLDialogElement>;

/**
 * Opens a native `<dialog>` as a modal for as long as it is mounted. Spread the
 * result onto the element. React owns whether it is mounted, so the browser's
 * own ways of closing it are turned into `onClose`.
 */
export function useModalDialog(onClose: () => void) {
  const ref = useRef<HTMLDialogElement>(null);

  // Layout effect, so its cleanup runs while the element is still in the page.
  // That lets close() hand focus back to whatever opened the dialog.
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return {
    ref,
    onCancel: (e: DialogEvent) => {
      if (e.target !== e.currentTarget) return;
      e.preventDefault();
      onClose();
    },
    // The browser can force a close on a repeated Escape.
    onClose: (e: DialogEvent) => {
      if (e.target === e.currentTarget && !e.currentTarget.open) onClose();
    },
  };
}
