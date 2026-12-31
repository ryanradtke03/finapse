import { Prisma } from "@prisma/client";
import { describe, expect, it } from "vitest";
import { AccessTokenError, describeSyncError } from "../plaid.syncErrors";

// What the Plaid client throws, including the secrets it carries.
const plaidError = (status?: number, errorCode?: string, code?: string) =>
  Object.assign(new Error("Request failed"), {
    isAxiosError: true,
    code,
    status,
    config: { headers: { "PLAID-SECRET": "s3cret" }, data: "access-token" },
    response: status && { status, data: { error_code: errorCode } },
  });
const finapseError = (status: number, message: string) =>
  Object.assign(new Error(message), { status });

describe("describeSyncError", () => {
  it.each([
    ["Plaid times out", plaidError(undefined, undefined, "ECONNABORTED"), "Plaid didn't answer (ECONNABORTED)"],
    ["too many requests", plaidError(429, "RATE_LIMIT"), "Plaid returned 429 (RATE_LIMIT)"],
    ["Plaid has an internal error", plaidError(500, "INTERNAL_SERVER_ERROR"), "Plaid returned 500 (INTERNAL_SERVER_ERROR)"],
    ["transactions changed during the download", plaidError(400, "TRANSACTIONS_SYNC_MUTATION_DURING_PAGINATION"), "Plaid returned 400 (TRANSACTIONS_SYNC_MUTATION_DURING_PAGINATION)"],
    ["the database drops out", new Prisma.PrismaClientKnownRequestError("SELECT secret details", { code: "P1001", clientVersion: "7" }), "Database error (PrismaClientKnownRequestError P1001)"],
    ["another process holds the bank's row", Object.assign(new Error("SELECT secret details"), { name: "DriverAdapterError", cause: { originalCode: "55P03" } }), "Database error (DriverAdapterError 55P03)"],
    ["anything else", new TypeError("private details"), "Unexpected error (TypeError)"],
    ["something that isn't an error", "private details", "Unexpected error"],
  ])("tries again when %s", (_name, err, reason) => {
    expect(describeSyncError(err)).toEqual({ permanent: false, reason });
  });

  it.each([
    ["the bank isn't in the database", finapseError(404, "Item not found")],
    ["the user must sign in again", finapseError(409, "Sign in again")],
    ["the bank is disconnected", finapseError(400, "PlaidItem is disconnected")],
    ["the access token can't be decrypted", new AccessTokenError()],
  ])("gives up when %s", (_name, err) => {
    expect(describeSyncError(err)).toEqual({
      permanent: true,
      reason: err.message,
    });
  });
});
