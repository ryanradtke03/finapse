import type { AiItem, KeyItem } from "./pairItems";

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
