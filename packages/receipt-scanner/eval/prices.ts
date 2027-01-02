import { toCents } from "../src/toCents";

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
