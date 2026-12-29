import { Ellipsis } from "lucide-react";
import { useRef, useState } from "react";
import { useDismiss } from "../../hooks/useDismiss";
import { IconButton } from "./IconButton";

export interface MenuAction {
  label: string;
  onSelect: () => void;
  tone?: "default" | "danger";
  disabled?: boolean;
}

interface MenuProps {
  /** Names the button, such as "More actions for Everyday Checking". */
  label: string;
  actions: MenuAction[];
}

/** Three-dot button that opens a short list of actions. */
export function Menu({ label, actions }: MenuProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  useDismiss(containerRef, open, () => setOpen(false));

  return (
    <div ref={containerRef} className="relative">
      <IconButton
        label={label}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <Ellipsis className="size-5" />
      </IconButton>
      {open && (
        <div className="absolute top-full right-0 z-30 mt-1 min-w-52 rounded-card border border-line bg-sheet p-1.5 shadow-2xl">
          {actions.map((action) => (
            <button
              key={action.label}
              type="button"
              disabled={action.disabled}
              onClick={() => {
                setOpen(false);
                action.onSelect();
              }}
              className={`flex min-h-11 w-full items-center rounded-field px-4 text-left text-sm whitespace-nowrap hover:bg-hover disabled:opacity-50 ${
                action.tone === "danger" ? "text-danger" : "text-ink"
              }`}
            >
              {action.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
