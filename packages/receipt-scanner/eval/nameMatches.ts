import pluralize from "pluralize";

// "batteries" -> "battery". The replace is for words like "cookie": the library
// turns "cookies" into "cooky" but leaves "cookie" alone.
function singular(word: string): string {
  return pluralize.singular(word).replace(/ie$/, "y");
}

// "Whole Milk, 1-GAL" -> ["whole", "milk", "1", "gal"]
function toWords(text: string): string[] {
  // "española" -> "espanola": split each accent off its letter, then drop it.
  const plain = text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
  return (plain.match(/[a-z0-9]+/g) ?? []).map(singular);
}

// accepted: every name that counts as right, e.g. ["whole milk", "milk"]
// mustHave: words that say what the item is; the AI needs at least one of them
export function nameMatches(
  aiName: string,
  accepted: string[],
  mustHave: string[],
): boolean {
  const aiWords = toWords(aiName);

  // Step 1: some accepted name contains every word the AI used.
  const noWrongWords = accepted.some((name) => {
    const nameWords = toWords(name);
    return aiWords.every((word) => nameWords.includes(word));
  });

  // Step 2: the AI said what the item actually is.
  const saysWhatItIs = mustHave
    .flatMap(toWords)
    .some((word) => aiWords.includes(word));

  return noWrongWords && saysWhatItIs;
}
