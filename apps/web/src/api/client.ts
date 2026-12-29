// Base URL for every API call, including the /api/v1 prefix.
//
// In production this is a RELATIVE path ("/api/v1") so requests hit the
// frontend's own origin and get proxied to the API by a platform rewrite rule
// (see `render.yaml`). That keeps the auth cookie first-party. Pointing this at
// the API's absolute URL makes `token` a third-party cookie, which iOS Safari
// blocks: login silently no-ops and refreshes bounce to the landing page.
export const apiBaseUrl =
  import.meta.env.VITE_API_URL ?? "http://localhost:3001/api/v1";

export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  /** Sent as JSON. */
  body?: unknown;
}

/** Call the API with the session cookie. Throws ApiError on a non-2xx. */
export async function request<T = void>(
  path: string,
  { method = "GET", body }: RequestOptions = {},
): Promise<T> {
  const res = await fetch(`${apiBaseUrl}${path}`, {
    method,
    credentials: "include",
    ...(body !== undefined && {
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  });

  // Some responses have no body, and a proxy error page isn't JSON.
  const data: unknown = await res.json().catch(() => undefined);

  if (!res.ok) {
    const message = (data as { error?: unknown } | undefined)?.error;
    throw new ApiError(
      typeof message === "string"
        ? message
        : "Something went wrong. Please try again.",
      res.status,
    );
  }

  return data as T;
}
