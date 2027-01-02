// "$1,204.50" -> 120450, "-1.00" -> -100, "unclear" -> null
export function toCents(text: string): number | null {
  const match = text.trim().match(/^(-?)\$?(\d+|\d{1,3}(?:,\d{3})+)\.(\d{2})$/);
  if (!match) return null;

  const [, minus, dollars, cents] = match;
  return Number(minus + dollars.replace(/,/g, "") + cents);
}
