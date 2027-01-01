import { nameMatches } from "./nameMatches";
import { priceMatches } from "./prices";

export type KeyItem = { names: string[]; mustHave: string[]; price: string };
export type AiItem = { name: string; price: string | null };
export type Pair = { ai: AiItem; key: KeyItem };

// Decides which AI item goes with which key item. Each one is used at most once.
// An AI item without a pair was made up. A key item without one was missed.
export function pairItems(aiItems: AiItem[], keyItems: KeyItem[]): Pair[] {
  const pairs: Pair[] = [];
  const usedAi = new Set<AiItem>();
  const usedKey = new Set<KeyItem>();

  function pairWhere(fits: (ai: AiItem, key: KeyItem) => boolean) {
    for (const ai of aiItems) {
      if (usedAi.has(ai)) continue;
      const key = keyItems.find((key) => !usedKey.has(key) && fits(ai, key));
      if (!key) continue;
      pairs.push({ ai, key });
      usedAi.add(ai);
      usedKey.add(key);
    }
  }

  const sameName = (ai: AiItem, key: KeyItem) =>
    nameMatches(ai.name, key.names, key.mustHave);

  // Exact matches go first, so a misread item can't take one that fits another.
  pairWhere(
    (ai, key) => sameName(ai, key) && priceMatches(ai.price, key.price),
  );
  pairWhere(sameName);

  return pairs;
}
