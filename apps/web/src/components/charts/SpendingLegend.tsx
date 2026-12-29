interface SpendingLegendProps {
  currentLabel: string;
  previousLabel?: string;
}

/**
 * Key for SpendingChart. Lives in its own file so it can render before the
 * chart library has loaded.
 */
export function SpendingLegend({
  currentLabel,
  previousLabel,
}: SpendingLegendProps) {
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-2 text-[13px] text-muted">
      <li className="flex items-center gap-2">
        <span className="h-[3px] w-4 bg-accent" />
        {currentLabel}
      </li>
      {previousLabel && (
        <li className="flex items-center gap-2">
          <span className="w-4 border-t-2 border-dashed border-muted" />
          {previousLabel}
        </li>
      )}
    </ul>
  );
}
