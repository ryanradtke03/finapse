import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { IconButton } from "../ui/IconButton";

interface ReferenceNumberProps {
  label: string;
  value: string;
}

/** Long identifier that wraps, with a copy button. */
export function ReferenceNumber({ label, value }: ReferenceNumberProps) {
  const [status, setStatus] = useState("");

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setStatus("Copied");
    } catch {
      setStatus("Couldn't copy");
    }
    setTimeout(() => setStatus(""), 1500);
  };

  return (
    <div className="flex items-center justify-between gap-3 py-2 text-sm">
      <div className="min-w-0">
        <p className="text-muted">
          {label}
          <span role="status" className="ml-2 text-ink">
            {status}
          </span>
        </p>
        <p className="mt-0.5 font-mono text-[13px] break-all">{value}</p>
      </div>
      <IconButton label={`Copy ${label}`} onClick={handleCopy}>
        {status === "Copied" ? (
          <Check className="size-4 text-accent" />
        ) : (
          <Copy className="size-4" />
        )}
      </IconButton>
    </div>
  );
}
