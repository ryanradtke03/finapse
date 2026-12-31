import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { afterEach, expect, it, vi } from "vitest";
import { limitDatabaseLocks } from "../lockLimits";

afterEach(() => vi.unstubAllEnvs());

// Why the worker needs these limits: check E in docs/bank-sync-fault-checks.md.
it("limits every new connection", async () => {
  vi.stubEnv("PGOPTIONS", "");
  limitDatabaseLocks();
  const client = new PrismaClient({
    adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
  });

  const settings = await client.$queryRaw`
    SELECT current_setting('idle_in_transaction_session_timeout') AS frozen,
           current_setting('lock_timeout') AS blocked
  `;
  await client.$disconnect();

  expect(settings).toEqual([{ frozen: "30s", blocked: "30s" }]);
});
