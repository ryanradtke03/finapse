import { pairItems, type AiItem, type KeyItem } from "./pairItems";
import { priceMatches } from "./prices";

export type Counts = {
  found: number; // pairs, so items with the right name
  inKey: number; // items really on the receipt
  listed: number; // items the AI listed
  pricesRight: number; // pairs that also have the right price
};

export function countItems(aiItems: AiItem[], keyItems: KeyItem[]): Counts {
  const pairs = pairItems(aiItems, keyItems);
  return {
    found: pairs.length,
    inKey: keyItems.length,
    listed: aiItems.length,
    pricesRight: pairs.filter(({ ai, key }) =>
      priceMatches(ai.price, key.price),
    ).length,
  };
}

// 3 and 4 -> "3 of 4". With nothing to judge, there's no score, not a zero.
function outOf(part: number, whole: number): string {
  return whole === 0 ? "n/a" : `${part} of ${whole}`;
}

// Takes counts, so the counts of many receipts can be added up first.
export function showScores(counts: Counts) {
  return {
    recall: outOf(counts.found, counts.inKey),
    precision: outOf(counts.found, counts.listed),
    pricesRight: outOf(counts.pricesRight, counts.found),
  };
}
