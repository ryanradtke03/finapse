import type { Request, Response } from "express";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../plaid.jobs", () => ({ enqueueSync: vi.fn() }));
vi.mock("../plaid.service", () => ({
  findItemByPlaidItemId: vi.fn(),
  syncTransactions: vi.fn(),
}));
vi.mock("../plaid.webhook", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../plaid.webhook")>()),
  verifyPlaidWebhook: vi.fn(),
}));

import { plaidWebhookHandler } from "../plaid.controller";
import { enqueueSync } from "../plaid.jobs";
import { findItemByPlaidItemId, syncTransactions } from "../plaid.service";
import { verifyPlaidWebhook } from "../plaid.webhook";

async function sendSyncWebhook() {
  const req = {
    header: () => "signature",
    body: {
      webhook_type: "TRANSACTIONS",
      webhook_code: "SYNC_UPDATES_AVAILABLE",
      item_id: "plaid-item-1",
    },
  } as unknown as Request;
  const res = { status: vi.fn().mockReturnThis(), json: vi.fn() };
  const next = vi.fn();
  await plaidWebhookHandler(req, res as unknown as Response, next);
  return { res, next };
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(verifyPlaidWebhook).mockResolvedValue(true);
  vi.mocked(findItemByPlaidItemId).mockResolvedValue({
    id: "item-1",
    userId: "user-1",
  });
});

describe("plaidWebhookHandler", () => {
  it("saves a job instead of syncing", async () => {
    const { res } = await sendSyncWebhook();

    expect(enqueueSync).toHaveBeenCalledExactlyOnceWith("item-1");
    expect(syncTransactions).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(200);
  });

  it("doesn't answer 200 when the job can't be saved", async () => {
    const failure = new Error("Database is down");
    vi.mocked(enqueueSync).mockRejectedValue(failure);

    const { res, next } = await sendSyncWebhook();

    // The error handler turns this into a 500.
    expect(next).toHaveBeenCalledWith(failure);
    expect(res.status).not.toHaveBeenCalled();
  });

  it("acknowledges a bank it doesn't know without saving a job", async () => {
    vi.mocked(findItemByPlaidItemId).mockResolvedValue(null);

    const { res } = await sendSyncWebhook();

    expect(enqueueSync).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(200);
  });

  it("rejects a bad signature without saving a job", async () => {
    vi.mocked(verifyPlaidWebhook).mockResolvedValue(false);

    const { res } = await sendSyncWebhook();

    expect(enqueueSync).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(401);
  });
});
