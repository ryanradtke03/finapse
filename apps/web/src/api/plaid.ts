import type { PlaidItem } from "@finapse/types";
import type { PlaidAccount } from "react-plaid-link";
import { request } from "./client";

interface SyncResult {
  added: number;
  modified: number;
  removed: number;
}

/**
 * Pass an institution id to get "update" mode when that bank is already
 * linked. After Plaid Link succeeds in update mode, call syncTransactions
 * with `item_id` instead of exchangeToken.
 */
export const createLinkToken = (institutionId?: string) =>
  request<{ link_token: string; mode: "new" | "update"; item_id?: string }>(
    "/plaid/create-link-token",
    { method: "POST", body: { institution_id: institutionId } },
  );

export const exchangeToken = (
  publicToken: string,
  institution: { id: string; name: string; accounts: PlaidAccount[] },
) =>
  request<{ success: boolean }>("/plaid/exchange-token", {
    method: "POST",
    body: { public_token: publicToken, institution },
  });

export const syncTransactions = (itemId: string) =>
  request<SyncResult>(`/plaid/sync/${itemId}`, { method: "POST" });

/**
 * Full re-sync, to fill in fields on transactions that were synced before
 * those columns existed (FIN-95, FIN-98).
 */
export const backfillTransactions = (itemId: string) =>
  request<SyncResult>(`/plaid/backfill/${itemId}`, { method: "POST" });

export const getItems = () => request<PlaidItem[]>("/plaid/item");

export const deleteItem = (id: string) =>
  request(`/plaid/item/${id}`, { method: "DELETE" });

export const deleteAccount = (id: string) =>
  request(`/plaid/account/${id}`, { method: "DELETE" });
