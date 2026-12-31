import { getPlaidErrorCode, isHttpClientError } from "../../lib/errors";

/** The bank's stored access token can't be read, so no sync can ever work. */
export class AccessTokenError extends Error {
  constructor() {
    super("The bank's access token can't be decrypted");
  }
}

export type SyncFailure = {
  /** Trying again won't help. */
  permanent: boolean;
  /** Safe to save and log: never holds a secret, a token or a query. */
  reason: string;
};

// The statuses that syncTransactions gives its own errors: the bank is
// disconnected, not in the database, or needs the user to sign in again.
const PERMANENT_STATUSES = [400, 404, 409];

/** Decide whether a failed sync is worth trying again, and say what happened. */
export function describeSyncError(err: unknown): SyncFailure {
  // Check this first: a Plaid error can carry a status of 400 too.
  if (isHttpClientError(err)) {
    return { permanent: false, reason: describePlaidError(err) };
  }
  if (!(err instanceof Error)) {
    return { permanent: false, reason: "Unexpected error" };
  }

  const { status, code, cause } = err as {
    status?: unknown;
    code?: unknown;
    cause?: { originalCode?: unknown };
  };
  if (
    err instanceof AccessTokenError ||
    PERMANENT_STATUSES.includes(status as number)
  ) {
    return { permanent: true, reason: err.message };
  }

  // Other messages can hold details of a query, so keep only the kind of error.
  // DriverAdapterError is Prisma's too, with Postgres's own code inside.
  const detail = [code, cause?.originalCode].find((c) => typeof c === "string");
  const kind = detail ? `${err.name} ${detail}` : err.name;
  return {
    permanent: false,
    reason: /^(Prisma|DriverAdapterError)/.test(err.name)
      ? `Database error (${kind})`
      : `Unexpected error (${kind})`,
  };
}

function describePlaidError(
  err: Error & { code?: string; response?: { status?: number } },
): string {
  const status = err.response?.status;
  if (!status) return `Plaid didn't answer (${err.code ?? "no response"})`;

  const code = getPlaidErrorCode(err);
  return `Plaid returned ${status}${code ? ` (${code})` : ""}`;
}
