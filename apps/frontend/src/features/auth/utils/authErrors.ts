/**
 * @file features/auth/utils/authErrors.ts
 * @description Maps a failed sign-in or create-account response to the notice the form shows (Epic 52 / Story 52-4).
 *   The server answers `{ code, message }` (the rate limiter answers 429 with the same shape). The notice comes from
 *   the `code` or the status, never from the server's message text, so the wording stays in one place.
 */

/** Thrown by `AuthContext` when sign-in or create-account is refused by the server. */
export class AuthError extends Error {
  readonly status: number;
  readonly code: string | undefined;

  constructor(status: number, code: string | undefined, message: string) {
    super(message);
    this.name = "AuthError";
    this.status = status;
    this.code = code;
  }
}

export const TOO_MANY_TRIES_NOTICE = "Too many tries. Wait a minute.";

const NOTICE_BY_CODE: Readonly<Record<string, string>> = {
  USER_EXISTS: "That email already has an account.",
  INVALID_CREDENTIALS: "That email and password do not match.",
};

/** Builds an `AuthError` from a refused response, reading the server's `code` when it sends one. */
export async function readAuthError(response: Response, fallback: string): Promise<AuthError> {
  const body: unknown = await response.json().catch(() => null);
  const code =
    typeof body === "object" && body !== null && "code" in body && typeof body.code === "string"
      ? body.code
      : undefined;
  return new AuthError(response.status, code, fallback);
}

/** The notice a form shows for a failed attempt. Unknown failures (offline, server error) show `fallback`. */
export function authNotice(error: unknown, fallback: string): string {
  if (error instanceof AuthError) {
    if (error.status === 429) return TOO_MANY_TRIES_NOTICE;
    const notice = error.code ? NOTICE_BY_CODE[error.code] : undefined;
    if (notice) return notice;
  }
  return fallback;
}
