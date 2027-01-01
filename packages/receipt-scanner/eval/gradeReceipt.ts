import type { AiItem, KeyItem } from "./pairItems";
import { priceMatches } from "./prices";
import { countItems } from "./scoreItems";

export type ScannedReceipt = {
  merchant: string | null;
  date: string | null;
  items: AiItem[];
  total: string | null;
};
export type Scan =
  | { outcome: "scanned"; receipt: ScannedReceipt }
  | { outcome: "rejected"; reason: string } // no total could be read
  | { outcome: "failed"; error: string }; // the AI call crashed

export type ReceiptKey = {
  merchantNames: string[];
  date: string | null;
  items: KeyItem[];
  total: string;
};
export type AnswerKey = ReceiptKey | { expected: "rejected: no total" };

export type Grade = "pass" | "fail" | "failed to scan";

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

// True when nothing was missed, nothing was made up and every price is right.
function allItemsRight(aiItems: AiItem[], keyItems: KeyItem[]): boolean {
  const { found, inKey, listed, pricesRight } = countItems(aiItems, keyItems);
  return found === inKey && found === listed && found === pricesRight;
}

export function gradeReceipt(scan: Scan, key: AnswerKey): Grade {
  // There's no answer to grade, so this isn't the AI reading it wrong.
  if (scan.outcome === "failed") return "failed to scan";

  // Some photos should be rejected, and rejecting any other photo is wrong.
  if ("expected" in key) return scan.outcome === "rejected" ? "pass" : "fail";
  if (scan.outcome === "rejected") return "fail";

  const { receipt } = scan;
  const allRight =
    merchantMatches(receipt.merchant, key.merchantNames) &&
    receipt.date === key.date &&
    priceMatches(receipt.total, key.total) &&
    allItemsRight(receipt.items, key.items);
  return allRight ? "pass" : "fail";
}
