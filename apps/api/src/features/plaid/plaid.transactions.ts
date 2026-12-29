import { randomUUID } from "node:crypto";
import { Prisma } from "@prisma/client";
import type { Transaction as PlaidTransaction } from "plaid";

// Postgres allows 65,535 parameters in one statement, and each row uses 17.
const BATCH_SIZE = 1000;

/**
 * Save transactions from Plaid, matching on Plaid's transaction id. If an id
 * comes up twice, the later one wins. Transactions in accounts missing from
 * `accountIds` (Plaid account id to ours) are skipped. Returns how many were
 * saved.
 *
 * Raw SQL because Prisma has no bulk upsert, and a query per row is too slow
 * for a bank with years of history.
 */
export async function upsertPlaidTransactions(
  tx: Prisma.TransactionClient,
  transactions: PlaidTransaction[],
  accountIds: Map<string, string>,
): Promise<number> {
  // Postgres rejects a batch that touches the same row twice.
  const rows = new Map<string, Prisma.Sql>();
  for (const t of transactions) {
    const accountId = accountIds.get(t.account_id);
    if (accountId) rows.set(t.transaction_id, toRow(t, accountId));
  }

  const values = Array.from(rows.values());
  for (let i = 0; i < values.length; i += BATCH_SIZE) {
    // The user's own fields (user_category, category_source, notes, tags) are
    // left out of the update, so a sync never overwrites them.
    await tx.$executeRaw`
      INSERT INTO transactions (
        id, plaid_transaction_id, account_id, amount, iso_currency_code, date,
        name, merchant_name, category, personal_finance_category,
        personal_finance_category_detail, payment_channel, merchant_entity_id,
        location, pending, created_at, updated_at
      )
      VALUES ${Prisma.join(values.slice(i, i + BATCH_SIZE))}
      ON CONFLICT (plaid_transaction_id) DO UPDATE SET
        account_id = EXCLUDED.account_id,
        amount = EXCLUDED.amount,
        iso_currency_code = EXCLUDED.iso_currency_code,
        date = EXCLUDED.date,
        name = EXCLUDED.name,
        merchant_name = EXCLUDED.merchant_name,
        category = EXCLUDED.category,
        personal_finance_category = EXCLUDED.personal_finance_category,
        personal_finance_category_detail = EXCLUDED.personal_finance_category_detail,
        payment_channel = EXCLUDED.payment_channel,
        merchant_entity_id = EXCLUDED.merchant_entity_id,
        location = EXCLUDED.location,
        pending = EXCLUDED.pending,
        updated_at = EXCLUDED.updated_at
    `;
  }

  return values.length;
}

// Column order matches the INSERT above.
function toRow(t: PlaidTransaction, accountId: string): Prisma.Sql {
  const now = new Date();
  const location =
    [t.location?.city, t.location?.region].filter(Boolean).join(", ") || null;

  return Prisma.sql`(
    ${randomUUID()}, ${t.transaction_id}, ${accountId},
    ${new Prisma.Decimal(t.amount)}, ${t.iso_currency_code ?? "USD"},
    ${new Date(t.date)}, ${t.name}, ${t.merchant_name ?? null},
    ${t.category ?? []}, ${t.personal_finance_category?.primary ?? null},
    ${t.personal_finance_category?.detailed ?? null},
    ${t.payment_channel ?? null}, ${t.merchant_entity_id ?? null},
    ${location}, ${t.pending}, ${now}, ${now}
  )`;
}
