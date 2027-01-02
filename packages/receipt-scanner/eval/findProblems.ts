import type { AnswerKey, ReceiptKey, Scan, ScannedReceipt } from "./types";
import { pairItems } from "./pairItems";
import { priceMatches } from "./prices";

// "Applebee's" and "APPLEBEES" -> "applebees", "Café" -> "cafe"
function lettersAndNumbers(text: string): string {
  return text
    .normalize("NFD")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function merchantMatches(aiName: string | null, accepted: string[]): boolean {
  if (aiName === null) return false;
  return accepted.map(lettersAndNumbers).includes(lettersAndNumbers(aiName));
}

function wrong(what: string, ai: string | null, right: string | null): string {
  return `${what}: AI said ${ai ?? "nothing"}, should be ${right ?? "nothing"}`;
}

function itemProblems(receipt: ScannedReceipt, key: ReceiptKey): string[] {
  const pairs = pairItems(receipt.items, key.items);
  const missed = key.items.filter((k) => !pairs.some((p) => p.key === k));
  const madeUp = receipt.items.filter((a) => !pairs.some((p) => p.ai === a));
  const badPrices = pairs.filter((p) => !priceMatches(p.ai.price, p.key.price));
  return [
    ...missed.map((k) => `missed: ${k.names[0]} ${k.price}`),
    ...madeUp.map((a) => `made up: ${a.name} ${a.price ?? "(no price)"}`),
    ...badPrices.map((p) =>
      wrong(`price of ${p.key.names[0]}`, p.ai.price, p.key.price),
    ),
  ];
}

// Everything wrong with an answer, in plain words. An empty list means it's right.
export function findProblems(
  scan: Exclude<Scan, { outcome: "failed" }>,
  key: AnswerKey,
): string[] {
  // Some photos should be rejected, and rejecting any other photo is wrong.
  if ("expected" in key) {
    return scan.outcome === "rejected" ? [] : ["should have been rejected"];
  }
  if (scan.outcome === "rejected") {
    return [`rejected a readable receipt: ${scan.reason}`];
  }

  const { receipt } = scan;
  const problems: string[] = [];
  if (!merchantMatches(receipt.merchant, key.merchantNames)) {
    problems.push(wrong("merchant", receipt.merchant, key.merchantNames[0]));
  }
  if (receipt.date !== key.date) {
    problems.push(wrong("date", receipt.date, key.date));
  }
  if (!priceMatches(receipt.total, key.total)) {
    problems.push(wrong("total", receipt.total, key.total));
  }
  return [...problems, ...itemProblems(receipt, key)];
}
