// "$1,204.50" -> 120450, "-1.00" -> -100, "unclear" -> null
export function toCents(text: string): number | null {
  const match = text.trim().match(/^(-?)\$?(\d+|\d{1,3}(?:,\d{3})+)\.(\d{2})$/);
  if (!match) return null;

  const [, minus, dollars, cents] = match;
  return Number(minus + dollars.replace(/,/g, "") + cents);
}

export function priceMatches(
  aiPrice: string | null,
  keyPrice: string,
): boolean {
  const keyCents = toCents(keyPrice);
  // A bad price in the key is our mistake, so stop instead of blaming the AI.
  if (keyCents === null) {
    throw new Error(`The answer key has a bad price: "${keyPrice}"`);
  }

  // A bad price from the AI is null here, which never equals a real price.
  return aiPrice !== null && toCents(aiPrice) === keyCents;
}
