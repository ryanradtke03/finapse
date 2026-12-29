import type { Budget } from "@finapse/types";
import { request } from "./client";

export interface BudgetInput {
  category: string;
  limitAmount: string;
  /** First of the month, YYYY-MM-01. */
  periodStart: string;
}

/** One month's budgets, or every budget when `periodStart` is omitted. */
export const getBudgets = (periodStart?: string) =>
  request<Budget[]>(
    periodStart
      ? `/budget?periodStart=${encodeURIComponent(periodStart)}`
      : "/budget",
  );

export const createBudget = (data: BudgetInput) =>
  request<Budget>("/budget", { method: "POST", body: data });

export const updateBudget = (id: string, data: Partial<BudgetInput>) =>
  request<Budget>(`/budget/${id}`, { method: "PUT", body: data });

export const deleteBudget = (id: string) =>
  request(`/budget/${id}`, { method: "DELETE" });

export const copyBudgets = (from: string, to: string) =>
  request<{ copied: number }>("/budget/copy", {
    method: "POST",
    body: { from, to },
  });
