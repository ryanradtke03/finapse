type PlaidErrorBody = {
  error_type?: string;
  error_code?: string;
  request_id?: string;
};

type HttpClientError = Error & {
  isAxiosError: true;
  code?: string;
  response?: { status?: number; data?: unknown };
};

// The Plaid SDK throws raw Axios errors.
export function isHttpClientError(err: unknown): err is HttpClientError {
  return (
    err instanceof Error &&
    (err as Partial<HttpClientError>).isAxiosError === true
  );
}

function getPlaidErrorBody(err: HttpClientError): PlaidErrorBody {
  const data = err.response?.data;
  return typeof data === "object" && data !== null ? data : {};
}

export function getPlaidErrorCode(err: unknown): string | undefined {
  return isHttpClientError(err) ? getPlaidErrorBody(err).error_code : undefined;
}

/**
 * Pass every caught error through this before logging it. An Axios error holds
 * the whole request, so logging one raw prints the Plaid secret (headers) and
 * the bank's access token (body). Other errors are returned unchanged.
 */
export function toLoggableError(err: unknown): unknown {
  if (!isHttpClientError(err)) return err;

  const { error_type, error_code, request_id } = getPlaidErrorBody(err);
  return {
    message: err.message,
    code: err.code,
    status: err.response?.status,
    error_type,
    error_code,
    request_id,
  };
}
