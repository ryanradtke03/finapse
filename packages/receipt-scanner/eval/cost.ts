import { MAX_TOKENS } from "../src/scanReceipt";

// Dollars per million tokens, checked on January 1, 2027:
// https://platform.claude.com/docs/en/about-claude/pricing
const PRICES: Record<string, { input: number; output: number }> = {
  "claude-haiku-5-5": { input: 0.1, output: 0.5 },
  "claude-sonnet-5-6": { input: 2, output: 10 },
  "claude-opus-5-6": { input: 4, output: 20 },
};

// A photo is at most 4,784 tokens. The rest is room for the list of blanks.
const PHOTO_AND_SHAPE = 8_000;

export function costOf(
  model: string,
  tokens: { input: number; output: number },
): number {
  const price = PRICES[model];
  if (!price) throw new Error(`There's no price for the model "${model}"`);
  return (
    (tokens.input * price.input + tokens.output * price.output) / 1_000_000
  );
}

// The most one scan can cost: the biggest photo and the longest answer.
// A token is at least one byte, so the prompt can't have more tokens than bytes.
export function mostPerScan(model: string, promptText: string): number {
  const input = PHOTO_AND_SHAPE + Buffer.byteLength(promptText);
  return costOf(model, { input, output: MAX_TOKENS });
}
