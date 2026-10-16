/** What a Better Auth client call returns as `error` (status 0 or absent when the request never got an answer). */
export type ClientAuthError = { code?: string; message?: string; status?: number } | null | undefined;

export const UNREACHABLE = "We couldn't reach the sign-in service. Check your connection and try again.";

/** Rate limiting, an auth-service outage or no response at all: worth retrying, not a problem with the request. */
export const isTransient = (error: NonNullable<ClientAuthError>) =>
  !error.status || error.status === 429 || error.status >= 500;
