interface ProgressBarProps {
  value: number;
  max: number;
  /** Any CSS color. Defaults to the accent. */
  color?: string;
  /** Set when the bar isn't already described by the text beside it. */
  label?: string;
}

export function ProgressBar({
  value,
  max,
  color = "var(--color-accent)",
  label,
}: ProgressBarProps) {
  const percent = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;

  return (
    <span
      className="block h-2 overflow-hidden rounded-full bg-track"
      {...(label
        ? {
            role: "progressbar",
            "aria-label": label,
            "aria-valuenow": Math.round(percent),
          }
        : { "aria-hidden": true })}
    >
      <span
        className="block h-full rounded-full transition-[width] duration-300"
        style={{ width: `${percent}%`, backgroundColor: color }}
      />
    </span>
  );
}
