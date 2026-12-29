import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { inspect } from "node:util";
import type { Request, Response } from "express";
import { Configuration, PlaidApi } from "plaid";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { errorHandler } from "../../middleware/errorHandler";
import { getPlaidErrorCode, toLoggableError } from "../errors";

const SECRET = "test-plaid-secret";
const ACCESS_TOKEN = "access-test-token";

let server: Server;
let plaidError: unknown;

beforeAll(async () => {
  server = createServer((req, res) => {
    req.resume();
    res.writeHead(400, { "Content-Type": "application/json" });
    res.end(
      JSON.stringify({
        error_type: "ITEM_ERROR",
        error_code: "ITEM_LOGIN_REQUIRED",
        request_id: "req_1",
      }),
    );
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));

  const client = new PlaidApi(
    new Configuration({
      basePath: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
      baseOptions: { proxy: false, headers: { "PLAID-SECRET": SECRET } },
    }),
  );
  plaidError = await client
    .accountsGet({ access_token: ACCESS_TOKEN })
    .catch((err: unknown) => err);
});

afterAll(() => {
  server.close();
});

describe("toLoggableError", () => {
  it("keeps what identifies a Plaid error and drops the credentials", () => {
    // The raw error does hold them, or this test would prove nothing.
    expect(inspect(plaidError)).toContain(SECRET);
    expect(inspect(plaidError)).toContain(ACCESS_TOKEN);

    expect(toLoggableError(plaidError)).toEqual({
      message: "Request failed with status code 400",
      code: "ERR_BAD_REQUEST",
      status: 400,
      error_type: "ITEM_ERROR",
      error_code: "ITEM_LOGIN_REQUIRED",
      request_id: "req_1",
    });
  });

  it("returns other errors unchanged", () => {
    const err = new Error("boom");
    expect(toLoggableError(err)).toBe(err);
  });
});

describe("errorHandler", () => {
  it("logs no credentials from an unhandled Plaid error", () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const res = { status: vi.fn().mockReturnThis(), json: vi.fn() };

    // Plaid's own 5xx, which is what the handler logs.
    const serverError = Object.assign(plaidError as Error, { status: 500 });
    errorHandler(
      serverError,
      {} as Request,
      res as unknown as Response,
      vi.fn(),
    );

    const logged = inspect(log.mock.calls, { depth: null });
    log.mockRestore();
    expect(logged).toContain("ITEM_LOGIN_REQUIRED");
    expect(logged).not.toContain(SECRET);
    expect(logged).not.toContain(ACCESS_TOKEN);
  });
});

describe("getPlaidErrorCode", () => {
  it("reads the code from Plaid errors only", () => {
    expect(getPlaidErrorCode(plaidError)).toBe("ITEM_LOGIN_REQUIRED");
    expect(getPlaidErrorCode(new Error("boom"))).toBeUndefined();
  });
});
