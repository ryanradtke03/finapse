import { ApiError } from "../api/client";

/**
 * Message to show a person for anything thrown by the API layer. Server faults
 * and dropped connections (a TypeError from fetch) carry technical messages, so
 * those get the fallback.
 */
export function getErrorMessage(
  error: unknown,
  fallback = "Something went wrong. Please try again.",
): string {
  const isTechnical =
    error instanceof TypeError ||
    (error instanceof ApiError && error.status >= 500);

  if (error instanceof Error && error.message && !isTechnical) {
    return error.message;
  }
  return fallback;
}
