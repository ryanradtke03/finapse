import type { SpendingTrends, Transaction } from "@finapse/types";
import { request } from "./client";

export interface SummaryFilters {
  // Each array entry is sent as its own repeated query param.
  accountId?: string[];
  /** A main category includes its subcategories. */
  category?: string[];
  /** "true" keeps only transactions tagged as subscriptions. */
  subscriptions?: string;
  startDate?: string;
  endDate?: string;
}

export interface TransactionFilters extends SummaryFilters {
  search?: string;
  limit?: number;
  cursor?: string;
}

export interface TransactionsResponse {
  transactions: Transaction[];
  nextCursor: string | null;
  // Totals across the ENTIRE filtered set (not just the returned page).
  // totalAmount is signed net (positive = net outflow/spend).
  totalAmount: number;
  totalCount: number;
}

export interface TransactionSummary {
  byCategory: { category: string; total: number; count: number }[];
  byDay: { date: string; spending: number; income: number }[];
  totalSpent: number;
  totalIncome: number;
}

export interface TrendFilters {
  /** The user's own date, YYYY-MM-DD. */
  today: string;
  accountId?: string[];
}

export interface TransactionPatch {
  // `category` maps to the server-side userCategory override; null clears it.
  category?: string | null;
  notes?: string | null;
  tags?: string[];
  // When set with a non-null category, also apply that category to the
  // merchant: "all" back-fills existing transactions too.
  applyToMerchant?: "future" | "all";
}

export interface CreateTransactionInput {
  accountId: string;
  // Signed: positive = expense, negative = income (set by the form's toggle).
  amount: number;
  date: string; // YYYY-MM-DD
  name: string; // description / payee
  category: string;
  notes?: string | null;
  tags?: string[];
}

function toQuery(filters: TransactionFilters | TrendFilters): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value === undefined || value === "") continue;
    for (const item of [value].flat()) params.append(key, String(item));
  }
  return params.toString();
}

export const getTransactions = (filters: TransactionFilters = {}) =>
  request<TransactionsResponse>(`/transaction?${toQuery(filters)}`);

export const getTransactionCategories = async () => {
  const data = await request<{ categories: string[] }>(
    "/transaction/categories",
  );
  return data.categories;
};

export const getTransactionSummary = async (filters: SummaryFilters = {}) => {
  const data = await request<{ summary: TransactionSummary }>(
    `/transaction/summary?${toQuery(filters)}`,
  );
  return data.summary;
};

export const getSpendingTrends = async (filters: TrendFilters) => {
  const data = await request<{ trends: SpendingTrends }>(
    `/transaction/trends?${toQuery(filters)}`,
  );
  return data.trends;
};

export const getTransaction = async (id: string) => {
  const data = await request<{ transaction: Transaction }>(
    `/transaction/${id}`,
  );
  return data.transaction;
};

export const createTransaction = async (input: CreateTransactionInput) => {
  const data = await request<{ transaction: Transaction }>("/transaction", {
    method: "POST",
    body: input,
  });
  return data.transaction;
};

export const updateTransaction = async (
  id: string,
  patch: TransactionPatch,
) => {
  const data = await request<{ transaction: Transaction }>(
    `/transaction/${id}`,
    { method: "PATCH", body: patch },
  );
  return data.transaction;
};

export const deleteTransaction = (id: string) =>
  request(`/transaction/${id}`, { method: "DELETE" });
