interface StatCardProps {
  label: string;
  value: string;
  note?: string;
  tone?: "default" | "positive";
}

/** One figure in a stat grid. Render inside a `<dl>`. */
export function StatCard({
  label,
  value,
  note,
  tone = "default",
}: StatCardProps) {
  return (
    <div className="flex min-w-0 flex-col gap-2 rounded-card bg-panel p-4.5 md:gap-3 md:rounded-card-lg md:px-7 md:py-6.5">
      <dt className="text-sm text-muted">{label}</dt>
      <dd
        className={`truncate text-[27px] leading-none font-medium tracking-[-0.04em] xl:text-4xl ${
          tone === "positive" ? "text-accent" : "text-ink"
        }`}
      >
        {value}
      </dd>
      {note && <dd className="text-[13px] leading-snug text-muted">{note}</dd>}
    </div>
  );
}
