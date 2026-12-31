// @vitest-environment node
/**
 * @file features/auth/utils/__tests__/authErrors.test.ts
 * @description Tests for the sign-in and create-account notice mapping (Epic 52 / Story 52-4): the notice comes from
 * the server's `code` or a 429, never from the server's message text.
 */

import { describe, it, expect } from "vitest";
import { AuthError, authNotice, readAuthError, TOO_MANY_TRIES_NOTICE } from "../authErrors";

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("readAuthError", () => {
  it("reads the status and the server's code from a `{ code, message }` body", async () => {
    const error = await readAuthError(
      jsonResponse(401, { code: "INVALID_CREDENTIALS", message: "Invalid email or password" }),
      "Login failed",
    );

    expect(error).toBeInstanceOf(AuthError);
    expect(error.status).toBe(401);
    expect(error.code).toBe("INVALID_CREDENTIALS");
    expect(error.message).toBe("Login failed");
  });

  it("leaves the code undefined when the body is not JSON", async () => {
    const response = new Response("<html>bad gateway</html>", { status: 502 });
    const error = await readAuthError(response, "Login failed");

    expect(error.status).toBe(502);
    expect(error.code).toBeUndefined();
  });

  it("ignores a body whose code is not a string", async () => {
    const error = await readAuthError(jsonResponse(409, { code: 42 }), "Registration failed");
    expect(error.code).toBeUndefined();
  });
});

describe("authNotice", () => {
  it("maps USER_EXISTS to the taken-email notice", () => {
    const notice = authNotice(new AuthError(409, "USER_EXISTS", "x"), "Registration failed");
    expect(notice).toBe("That email already has an account.");
  });

  it("maps INVALID_CREDENTIALS to the wrong-password notice", () => {
    const notice = authNotice(new AuthError(401, "INVALID_CREDENTIALS", "x"), "Login failed");
    expect(notice).toBe("That email and password do not match.");
  });

  it("shows the rate-limit notice for any 429, whatever its code", () => {
    expect(authNotice(new AuthError(429, "RATE_LIMIT_EXCEEDED", "x"), "Login failed")).toBe(
      TOO_MANY_TRIES_NOTICE,
    );
    expect(authNotice(new AuthError(429, undefined, "x"), "Login failed")).toBe(
      "Too many tries. Wait a minute.",
    );
  });

  it("falls back for an unknown code, a plain error or a network failure", () => {
    expect(authNotice(new AuthError(500, "LOGIN_FAILED", "x"), "Login failed")).toBe(
      "Login failed",
    );
    expect(authNotice(new TypeError("Failed to fetch"), "Login failed")).toBe("Login failed");
    expect(authNotice(undefined, "Registration failed")).toBe("Registration failed");
  });
});
