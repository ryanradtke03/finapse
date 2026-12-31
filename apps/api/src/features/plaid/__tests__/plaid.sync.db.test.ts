import type { AddressInfo } from "node:net";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { plaidClient } = vi.hoisted(() => ({
  plaidClient: {
    itemPublicTokenExchange: vi.fn(),
    accountsGet: vi.fn(),
    transactionsSync: vi.fn(),
  },
}));
vi.mock("../../../lib/plaidClient", () => ({ plaidClient }));
vi.mock("../plaid.webhook", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../plaid.webhook")>()),
  verifyPlaidWebhook: vi.fn(async () => true),
}));

import { createApp } from "../../../app";
import { prisma } from "../../../db/prisma";
import {
  createBank,
  createUser,
  getJobs,
  withFailingJobInserts,
} from "../../../testing/db";
import { enqueueSync } from "../plaid.jobs";
import { exchangePublicToken } from "../plaid.service";
import { runNextJob } from "../plaid.worker";

const account = {
  account_id: "db-test-account",
  name: "Checking",
  mask: "1111",
  type: "depository",
  subtype: "checking",
  balances: { current: 100, available: 100, iso_currency_code: "USD" },
};
const transaction = {
  transaction_id: "db-test-transaction",
  account_id: account.account_id,
  amount: 12.5,
  date: "2026-12-01",
  name: "Coffee",
  pending: false,
};

beforeEach(() => {
  plaidClient.itemPublicTokenExchange.mockResolvedValue({
    data: { access_token: "access-token", item_id: "db-test-item" },
  });
  plaidClient.accountsGet.mockResolvedValue({ data: { accounts: [account] } });
  plaidClient.transactionsSync.mockResolvedValue({
    data: {
      added: [transaction],
      modified: [],
      removed: [],
      accounts: [account],
      has_more: false,
      next_cursor: "cursor-1",
    },
  });
});

describe("connecting a new bank", () => {
  const connect = (userId: string) =>
    exchangePublicToken({
      userId,
      public_token: "public-token",
      institution: { id: "ins_1", name: "Test Bank" },
    });
  const findBanks = (userId: string) =>
    prisma.plaidItem.findMany({
      where: { userId },
      include: { accounts: true, syncJobs: true },
    });

  it("saves the bank, its accounts and one waiting job (G1.1)", async () => {
    const user = await createUser();

    await connect(user.id);

    await expect(findBanks(user.id)).resolves.toMatchObject([
      { accounts: [{ name: "Checking" }], syncJobs: [{ status: "WAITING" }] },
    ]);
  });

  it("saves nothing when the job can't be saved (G1.2)", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const user = await createUser();

    await withFailingJobInserts(() =>
      expect(connect(user.id)).rejects.toThrow("refused by a test"),
    );

    await expect(findBanks(user.id)).resolves.toEqual([]);
    await expect(
      prisma.account.count({ where: { plaidAccountId: account.account_id } }),
    ).resolves.toBe(0);
  });
});

describe("a sync webhook", () => {
  async function sendWebhook(itemId: string) {
    const server = createApp().listen(0);
    try {
      const { port } = server.address() as AddressInfo;
      return await fetch(`http://127.0.0.1:${port}/api/v1/plaid/webhook`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          webhook_type: "TRANSACTIONS",
          webhook_code: "SYNC_UPDATES_AVAILABLE",
          item_id: itemId,
        }),
      });
    } finally {
      server.close();
    }
  }

  it("saves a job", async () => {
    const bank = await createBank();

    expect((await sendWebhook(bank.itemId)).status).toBe(200);
    await expect(getJobs(bank.id)).resolves.toHaveLength(1);
  });

  it("gets a 500 when the job can't be saved (G1.3)", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const bank = await createBank();

    const response = await withFailingJobInserts(() =>
      sendWebhook(bank.itemId),
    );

    expect(response.status).toBe(500);
  });
});

describe("running a bank's job again", () => {
  it("keeps the user's category, notes and tags (G3.3)", async () => {
    const bank = await createBank();
    const where = { plaidTransactionId: transaction.transaction_id };
    const edits = {
      userCategory: "GROCERIES",
      categorySource: "MANUAL",
      notes: "Beans for the office",
      tags: ["work"],
    };
    await enqueueSync(bank.id);
    await runNextJob("worker-a");
    await prisma.transaction.update({ where, data: edits });

    // The same transaction arrives again, with a corrected amount.
    plaidClient.transactionsSync.mockResolvedValue({
      data: {
        added: [{ ...transaction, amount: 13 }],
        modified: [],
        removed: [],
        accounts: [account],
        has_more: false,
        next_cursor: "cursor-2",
      },
    });
    await enqueueSync(bank.id);
    await runNextJob("worker-a");

    const saved = await prisma.transaction.findMany({ where });
    expect(saved).toHaveLength(1);
    expect(saved[0]).toMatchObject(edits);
    expect(saved[0].amount.toNumber()).toBe(13);
  });
});
