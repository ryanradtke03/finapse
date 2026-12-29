import { useEffect, useRef } from "react";

interface CheckboxRowProps {
  label: string;
  checked: boolean;
  /** Some, but not all, of the group this row stands for. */
  indeterminate?: boolean;
  onChange: () => void;
  /** Category dot. */
  color?: string;
  /** Quiet text after the label, such as a count. */
  note?: string;
}

export function CheckboxRow({
  label,
  checked,
  indeterminate = false,
  onChange,
  color,
  note,
}: CheckboxRowProps) {
  const ref = useRef<HTMLInputElement>(null);

  // `indeterminate` only exists as a DOM property.
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate;
  }, [indeterminate]);

  return (
    <label className="flex min-h-11 min-w-0 flex-1 items-center gap-3 rounded-field px-3 text-[15px] hover:bg-hover md:text-sm">
      <input
        ref={ref}
        type="checkbox"
        checked={checked}
        onChange={onChange}
        className="size-4.5 shrink-0 accent-accent"
      />
      {color && (
        <span
          className="size-2 shrink-0 rounded-full"
          style={{ backgroundColor: color }}
        />
      )}
      <span className="min-w-0 truncate">{label}</span>
      {note && <span className="text-[13px] text-muted">{note}</span>}
    </label>
  );
}
