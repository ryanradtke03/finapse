/** Remove `items` when they are all selected already, otherwise add them. */
export function toggle(selected: string[], items: string[]): string[] {
  return items.every((item) => selected.includes(item))
    ? selected.filter((value) => !items.includes(value))
    : [...new Set([...selected, ...items])];
}

/** Pill text for a multi-select. Nothing selected means everything. */
export function summarizeSelection(
  values: string[],
  noun: "accounts" | "categories",
  options: { value: string; label: string }[],
): { summary: string; shortSummary: string } {
  if (values.length === 0) {
    return {
      summary: `All ${noun}`,
      shortSummary: noun === "accounts" ? "Accounts" : "Categories",
    };
  }
  const only =
    values.length === 1
      ? options.find((option) => option.value === values[0])
      : undefined;
  return {
    summary: only?.label ?? `${values.length} ${noun}`,
    shortSummary: only?.label ?? `${values.length} selected`,
  };
}
