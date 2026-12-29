import { ChevronDown } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import { useDismiss } from "../../hooks/useDismiss";
import { DESKTOP_QUERY, useMediaQuery } from "../../hooks/useMediaQuery";
import { Button } from "../ui/Button";
import { Dialog } from "../ui/Dialog";

interface FilterMenuProps {
  /** What is being filtered, such as "Time frame". */
  title: string;
  /** Current value. */
  summary: string;
  /** Shorter current value for phones, where three pills share a row. */
  shortSummary?: string;
  children: (close: () => void) => ReactNode;
}

/**
 * Pill that opens filter options: a popover on desktop, a bottom sheet on
 * phones. The options themselves are the same in both.
 */
export function FilterMenu({
  title,
  summary,
  shortSummary = summary,
  children,
}: FilterMenuProps) {
  const [open, setOpen] = useState(false);
  const isDesktop = useMediaQuery(DESKTOP_QUERY);
  const containerRef = useRef<HTMLDivElement>(null);
  const close = () => setOpen(false);
  useDismiss(containerRef, open && isDesktop, close);

  return (
    <div ref={containerRef} className="relative min-w-0 flex-1 md:flex-none">
      <button
        type="button"
        aria-label={`${title}: ${summary}`}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="inline-flex min-h-11 w-full items-center justify-center gap-1 rounded-full bg-raised px-2 text-[13px] transition-colors duration-150 hover:bg-raised-hover md:gap-1.5 md:px-4.5 md:text-sm"
      >
        <span className="truncate">{isDesktop ? summary : shortSummary}</span>
        <ChevronDown className="size-3.5 shrink-0 text-muted" />
      </button>

      {open && isDesktop && (
        <div className="absolute top-full left-1/2 z-30 mt-2 max-h-[min(28rem,60dvh)] w-92 -translate-x-1/2 overflow-y-auto overscroll-contain rounded-panel border border-line bg-sheet p-2 text-left shadow-2xl">
          {children(close)}
        </div>
      )}

      {open && !isDesktop && (
        <Dialog title={title} onClose={close}>
          <div>{children(close)}</div>
          <Button onClick={close}>Show results</Button>
        </Dialog>
      )}
    </div>
  );
}
