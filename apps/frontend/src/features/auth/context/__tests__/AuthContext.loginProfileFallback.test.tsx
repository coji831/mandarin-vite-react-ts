/**
 * @file features/auth/context/__tests__/AuthContext.loginProfileFallback.test.tsx
 * @description Regression for the fail-closed admin default after login (Epic 47).
 *
 * The login and register bodies omit `isAdmin`; the profile read (`GET /auth/me`)
 * carries it. When that read fails after a successful login, the provider falls back
 * to the body user and must set `isAdmin: false` explicitly, so AdminRoute redirects
 * with a visible flag rather than an absent one. The sign-in itself must still succeed.
 *
 * Integration tier: the real `AuthProvider` over MSW, no service mocks.
 */
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { clearLogoutCallback } from "services";
import { server } from "src/mocks/server";
import { AuthProvider, useAuth } from "../AuthContext";

const LOGIN = "http://localhost:3001/api/v1/auth/login";
const ME = "http://localhost:3001/api/v1/auth/me";
const REFRESH = "http://localhost:3001/api/v1/auth/refresh";
const PHASE_GATE = "http://localhost:3001/api/v1/progression/phase-gate";

/** Well-formed, non-expired JWT so the request interceptor never pre-refreshes. */
function createToken(label: string): string {
  const header = btoa(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const body = btoa(JSON.stringify({ exp: Date.now() / 1000 + 3600, label }));
  return `${header}.${body}.invalid-signature`;
}

const TOKEN = createToken("login-token");

function Harness() {
  const { user, login, isLoading } = useAuth();
  return (
    <div>
      <span data-testid="email">{user?.email ?? "guest"}</span>
      <span data-testid="is-admin">{user === null ? "none" : String(user.isAdmin)}</span>
      <span data-testid="boot-loading">{String(isLoading)}</span>
      <button onClick={() => void login({ email: "admin@example.com", password: "pw" })}>
        login
      </button>
    </div>
  );
}

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
beforeEach(() => localStorage.clear());
afterEach(() => {
  server.resetHandlers();
  localStorage.clear();
  clearLogoutCallback();
});
afterAll(() => server.close());

describe("AuthContext — login profile fallback fails closed (Epic 47)", () => {
  it("sets the user with isAdmin false when /auth/me rejects after login", async () => {
    server.use(
      // Boot with no stored token: the guest refresh is rejected (MISSING_TOKEN), as on a fresh device.
      http.post(REFRESH, () =>
        HttpResponse.json({ success: false, error: "MISSING_TOKEN" }, { status: 400 }),
      ),
      http.post(LOGIN, () =>
        HttpResponse.json(
          {
            success: true,
            data: {
              user: {
                id: "admin",
                email: "admin@example.com",
                displayName: "ADMIN",
                createdAt: "2026-01-01T00:00:00.000Z",
                updatedAt: "2026-01-01T00:00:00.000Z",
              },
              accessToken: TOKEN,
            },
          },
          { status: 200 },
        ),
      ),
      // The profile read fails: the login body has no isAdmin, so the fallback must supply false.
      http.get(ME, () => HttpResponse.json({ error: "unavailable" }, { status: 500 })),
      http.get(PHASE_GATE, () => HttpResponse.json({ error: "unavailable" }, { status: 500 })),
    );

    render(
      <AuthProvider>
        <Harness />
      </AuthProvider>,
    );

    // Let the boot-time guest refresh settle before signing in, so it cannot clear the new user.
    await waitFor(() => expect(screen.getByTestId("boot-loading").textContent).toBe("false"));

    fireEvent.click(screen.getByText("login"));

    // Sign-in succeeds with the body user even though the profile read failed.
    await waitFor(() => expect(screen.getByTestId("email").textContent).toBe("admin@example.com"));
    // The fail-closed default is explicit, not an absent flag.
    expect(screen.getByTestId("is-admin").textContent).toBe("false");
  });
});
