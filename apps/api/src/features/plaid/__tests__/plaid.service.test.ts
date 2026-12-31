import { beforeEach, describe, expect, it, vi } from "vitest";

const { prisma, plaidClient } = vi.hoisted(() => ({
  prisma: {
    plaidItem: {
      findFirst: vi.fn(),
      findMany: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
    },
    account: {
      findMany: vi.fn(),
      upsert: vi.fn(),
      createMany: vi.fn(),
    },
    merchantCategoryRule: { findMany: vi.fn() },
    $transaction: vi.fn(),
    $executeRaw: vi.fn(),
  },
  plaidClient: {
    itemPublicTokenExchange: vi.fn(),
    accountsGet: vi.fn(),
    transactionsSync: vi.fn(),
  },
}));

vi.mock("../../../db/prisma", () => ({ prisma }));
vi.mock("../../../lib/plaidClient", () => ({ plaidClient }));
vi.mock("../../../lib/encryption", () => ({
  encrypt: (s: string) => s,
  decrypt: (s: string) => s,
}));

import { exchangePublicToken, syncTransactions } from "../plaid.service";

const checking = {
  id: "new-1",
  name: "Checking",
  mask: "1111",
  type: "depository",
  subtype: "checking",
};
const savings = {
  id: "new-2",
  name: "Savings",
  mask: "2222",
  type: "depository",
  subtype: "savings",
};
const storedItem = {
  id: "item-1",
  userId: "user-1",
  institutionId: "ins_1",
  accessToken: "old-token",
  status: "ACTIVE",
  transactionCursor: "cursor-1",
  accounts: [checking],
};
const loginRequired = Object.assign(new Error("Request failed"), {
  isAxiosError: true,
  response: { status: 400, data: { error_code: "ITEM_LOGIN_REQUIRED" } },
});

const link = (accounts: (typeof checking)[]) =>
  exchangePublicToken({
    userId: "user-1",
    public_token: "public-token",
    institution: { id: "ins_1", name: "Test Bank", accounts },
  });

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, "log").mockImplementation(() => {});

  prisma.plaidItem.findMany.mockResolvedValue([storedItem]);
  prisma.plaidItem.findFirst.mockResolvedValue(storedItem);
  prisma.plaidItem.create.mockResolvedValue({ id: "item-2" });
  prisma.account.findMany.mockResolvedValue([checking]);
  prisma.merchantCategoryRule.findMany.mockResolvedValue([]);
  prisma.$transaction.mockImplementation((save) => save(prisma));
  plaidClient.accountsGet.mockResolvedValue({ data: { accounts: [] } });
  plaidClient.transactionsSync.mockResolvedValue({
    data: {
      added: [],
      modified: [],
      removed: [],
      accounts: [],
      has_more: false,
      next_cursor: "cursor-2",
    },
  });
  plaidClient.itemPublicTokenExchange.mockResolvedValue({
    data: { access_token: "new-token", item_id: "plaid-item-2" },
  });
});

describe("exchangePublicToken", () => {
  it("saves a new bank, its accounts and one sync job in one transaction", async () => {
    // A separate client, so a write outside the transaction isn't counted.
    const tx = {
      plaidItem: { create: vi.fn().mockResolvedValue({ id: "item-2" }) },
      account: { createMany: vi.fn() },
      $executeRaw: vi.fn(),
    };
    prisma.$transaction.mockImplementation((save) => save(tx));

    await link([savings]);

    expect(tx.plaidItem.create).toHaveBeenCalledOnce();
    expect(tx.account.createMany).toHaveBeenCalledOnce();
    expect(tx.$executeRaw).toHaveBeenCalledOnce();
    expect(tx.$executeRaw.mock.calls[0]).toContain("item-2");
    expect(prisma.plaidItem.create).not.toHaveBeenCalled();
    expect(prisma.$executeRaw).not.toHaveBeenCalled();
  });

  it("leaves the first sync of a new bank to its job", async () => {
    await link([savings]);

    expect(plaidClient.transactionsSync).not.toHaveBeenCalled();
  });

  it("saves nothing when Plaid doesn't return the accounts", async () => {
    const outage = new Error("Plaid is down");
    plaidClient.accountsGet.mockRejectedValue(outage);
    vi.spyOn(console, "error").mockImplementation(() => {});

    await expect(link([savings])).rejects.toBe(outage);
    expect(prisma.$transaction).not.toHaveBeenCalled();
    expect(prisma.plaidItem.create).not.toHaveBeenCalled();
  });

  it("links a second login at the same bank as its own item", async () => {
    const result = await link([savings]);

    expect(result).toEqual({ item: { id: "item-2" }, alreadyLinked: false });
    expect(prisma.plaidItem.create).toHaveBeenCalledOnce();
  });

  it("refreshes the existing item when the accounts are already linked", async () => {
    const result = await link([checking]);

    expect(result).toEqual({ item: storedItem, alreadyLinked: true });
    expect(plaidClient.itemPublicTokenExchange).not.toHaveBeenCalled();
    // From its saved cursor, not from the start.
    expect(plaidClient.transactionsSync).toHaveBeenCalledWith(
      expect.objectContaining({ cursor: "cursor-1" }),
    );
  });

  it("asks to reconnect when the existing item's login has expired", async () => {
    plaidClient.transactionsSync.mockRejectedValue(loginRequired);

    await expect(link([checking])).rejects.toMatchObject({ status: 409 });
    expect(prisma.plaidItem.updateMany).toHaveBeenCalledWith({
      where: { id: "item-1" },
      data: { status: "NEEDS_REAUTH" },
    });
    expect(prisma.plaidItem.update).not.toHaveBeenCalled();
  });

  it("refuses a mix of linked and new accounts, exchanging nothing", async () => {
    await expect(link([checking, savings])).rejects.toMatchObject({
      status: 409,
    });
    expect(plaidClient.itemPublicTokenExchange).not.toHaveBeenCalled();
  });

  it("ignores new accounts of a kind the app doesn't store", async () => {
    const mortgage = {
      ...savings,
      name: "Loan",
      type: "loan",
      subtype: "mortgage",
    };

    await expect(link([checking, mortgage])).resolves.toMatchObject({
      alreadyLinked: true,
    });
  });
});

describe("syncTransactions", () => {
  it("flags the item when Plaid says the login has expired", async () => {
    plaidClient.transactionsSync.mockRejectedValue(loginRequired);

    await expect(syncTransactions("user-1", "item-1")).rejects.toMatchObject({
      status: 409,
    });
    expect(prisma.plaidItem.updateMany).toHaveBeenCalledOnce();
  });

  it("leaves the status alone on other errors", async () => {
    const outage = new Error("Plaid is down");
    plaidClient.transactionsSync.mockRejectedValue(outage);

    await expect(syncTransactions("user-1", "item-1")).rejects.toBe(outage);
    expect(prisma.plaidItem.updateMany).not.toHaveBeenCalled();
  });
});
