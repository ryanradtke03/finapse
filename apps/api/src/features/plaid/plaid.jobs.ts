import { randomUUID } from "node:crypto";
import { prisma } from "../../db/prisma";

// Saves a waiting sync job for a bank. Does nothing if one is already waiting.
export async function enqueueSync(plaidItemId: string): Promise<void> {
  await prisma.$executeRaw`
    INSERT INTO sync_jobs (id, plaid_item_id, updated_at)
    VALUES (${randomUUID()}, ${plaidItemId}, now())
    ON CONFLICT DO NOTHING
  `;
}
