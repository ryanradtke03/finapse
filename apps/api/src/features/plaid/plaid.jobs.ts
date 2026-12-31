import { randomUUID } from "node:crypto";
import type { Prisma } from "@prisma/client";
import { prisma } from "../../db/prisma";

// Saves a waiting sync job for a bank. Does nothing if one is already waiting.
// Pass a transaction's client to save the job together with other changes.
export async function enqueueSync(
  plaidItemId: string,
  client: Prisma.TransactionClient = prisma,
): Promise<void> {
  await client.$executeRaw`
    INSERT INTO sync_jobs (id, plaid_item_id, updated_at)
    VALUES (${randomUUID()}, ${plaidItemId}, now())
    ON CONFLICT DO NOTHING
  `;
}
