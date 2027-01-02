/**
 * @file __tests__/expiredSessionLog.test.tsx
 * @description Minutes logged after the session expired stay with that learner; a guest and a
 * signed-out learner keep the guest behaviour. Real AuthProvider, MSW network.
 */
import { renderHook, act, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { ROUTE_PATTERNS } from "@mandarin/shared-constants";
import { AuthProvider, useAuth } from "features/auth";
import { requestAccessToken } from "services";
import { server } from "src/mocks/server";
import { getGuestSpeakingLogs, listPendingLogs } from "..";
import { useLogSpeaking } from "../hooks/useLogSpeaking";
import type { SpeakingLogRequest } from "..";

const BASE = "http://localhost:3001/api";
const USER = { id: "user-a", email: "a@example.com", displayName: "A" };
const sent: string[] = [];
const token = `x.${btoa(JSON.stringify({ exp: 4102444800 }))}.x`;
const staleToken = `x.${btoa(JSON.stringify({ exp: 0 }))}.x`;
const DAY_MS = 24 * 60 * 60 * 1000;

const ownerSeenDaysAgo = (days: number) => {
  const value = JSON.stringify({ id: USER.id, at: Date.now() - days * DAY_MS });
  localStorage.setItem("auth.sessionOwner", value);
  return value;
};

/** The app's wiring: the caller derives guest and user id from the auth state. */
function useScreen() {
  const auth = useAuth();
  const speaking = useLogSpeaking({
    isGuest: !auth.isAuthenticated,
    userId: auth.user?.id ?? null,
  });
  return { auth, speaking };
}

async function signedIn() {
  localStorage.setItem("accessToken", token);
  const view = renderHook(useScreen, { wrapper: AuthProvider });
  await waitFor(() => expect(view.result.current.auth.isAuthenticated).toBe(true));
  return view;
}

const expire = () => act(async () => void (await requestAccessToken().catch(() => {})));

async function logFive(log: ReturnType<typeof useScreen>["speaking"]["log"]) {
  let outcome: string | undefined;
  await act(async () => {
    outcome = await log({ clientLogId: "l-1", sessionType: "prompt", durationMinutes: 5 });
  });
  return outcome;
}

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  sent.length = 0;
  server.use(
    http.get(`${BASE}${ROUTE_PATTERNS.authMe}`, () =>
      HttpResponse.json({ data: { user: USER }, ...USER }),
    ),
    http.post(`${BASE}${ROUTE_PATTERNS.authRefresh}`, () =>
      HttpResponse.json({ code: "INVALID_TOKEN" }, { status: 401 }),
    ),
    http.post(`${BASE}${ROUTE_PATTERNS.authLogout}`, () => HttpResponse.json({})),
    http.post(`${BASE}${ROUTE_PATTERNS.authLogin}`, () =>
      HttpResponse.json({ data: { user: USER, accessToken: token } }),
    ),
    http.post(`${BASE}${ROUTE_PATTERNS.speakingLog}`, async ({ request }) => {
      sent.push(((await request.json()) as SpeakingLogRequest).clientLogId);
      return HttpResponse.json({ replayed: false });
    }),
  );
});
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe("logging after the session ends", () => {
  it("queues an expired learner's minutes and sends them after they sign in again", async () => {
    const { result } = await signedIn();
    const userId = result.current.auth.user!.id;
    // The sheet was opened while signed in: the session dies, then Save is pressed.
    await expire();

    expect(await logFive(result.current.speaking.log)).toBe("queued");
    expect(listPendingLogs(userId).map((e) => e.clientLogId)).toEqual(["l-1"]);
    expect(getGuestSpeakingLogs()).toEqual([]);
    expect(sent).toEqual([]);

    await act(() => result.current.auth.login({ email: USER.email, password: "test-only" }));
    await waitFor(() => expect(sent).toEqual(["l-1"]));
    await waitFor(() => expect(listPendingLogs(userId)).toEqual([]));
  });

  it("keeps guest behaviour after a deliberate sign-out", async () => {
    const { result } = await signedIn();
    const userId = result.current.auth.user!.id;
    await act(() => result.current.auth.logout());
    await expire();

    expect(await logFive(result.current.speaking.log)).toBe("guest");
    expect(listPendingLogs(userId)).toEqual([]);
    expect(getGuestSpeakingLogs()).toHaveLength(1);
  });

  it("still knows the learner after a reload on an expired session", async () => {
    (await signedIn()).unmount();
    localStorage.removeItem("accessToken");

    const { result } = renderHook(useScreen, { wrapper: AuthProvider });
    await waitFor(() => expect(result.current.auth.isLoading).toBe(false));

    expect(await logFive(result.current.speaking.log)).toBe("queued");
    expect(listPendingLogs(USER.id)).toHaveLength(1);
  });

  it("treats a sign-out made in another tab as a sign-out", async () => {
    const { result } = await signedIn();
    localStorage.removeItem("auth.sessionOwner");
    await expire();

    expect(await logFive(result.current.speaking.log)).toBe("guest");
    expect(listPendingLogs(USER.id)).toEqual([]);
  });

  it("forgets the learner once the refresh token would have lapsed", async () => {
    const { result } = await signedIn();
    await expire();
    ownerSeenDaysAgo(8);

    expect(await logFive(result.current.speaking.log)).toBe("guest");
  });

  it.each([
    ["no stored token", null],
    ["a stale stored token", staleToken],
  ])("does not revive a lapsed learner on a visit with %s", async (_name, stored) => {
    server.use(
      http.get(`${BASE}${ROUTE_PATTERNS.authMe}`, () => HttpResponse.json({}, { status: 401 })),
    );
    ownerSeenDaysAgo(8);
    if (stored) localStorage.setItem("accessToken", stored);

    const { result } = renderHook(useScreen, { wrapper: AuthProvider });
    await waitFor(() => expect(result.current.auth.isLoading).toBe(false));

    expect(await logFive(result.current.speaking.log)).toBe("guest");
    expect(listPendingLogs(USER.id)).toEqual([]);
  });

  it("does not restart the learner's 7 days on a signed-out visit", async () => {
    const seeded = ownerSeenDaysAgo(6);

    const { result } = renderHook(useScreen, { wrapper: AuthProvider });
    await waitFor(() => expect(result.current.auth.isLoading).toBe(false));

    expect(localStorage.getItem("auth.sessionOwner")).toBe(seeded);
  });

  it("keeps the learner of a tab left open for more than 7 days", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      const { result } = await signedIn();
      for (let week = 0; week < 2; week += 1) {
        vi.setSystemTime(Date.now() + 6 * DAY_MS);
        await act(() => vi.advanceTimersByTimeAsync(5 * 60 * 1000));
      }
      await expire();

      expect(await logFive(result.current.speaking.log)).toBe("queued");
    } finally {
      vi.useRealTimers();
    }
  });

  it.each([
    ["a server error", () => HttpResponse.json({}, { status: 500 })],
    ["a network failure", () => HttpResponse.error()],
  ])("stays signed in when the refresh meets %s", async (_name, respond) => {
    const { result } = await signedIn();
    server.use(http.post(`${BASE}${ROUTE_PATTERNS.authRefresh}`, respond));
    await expire();

    expect(result.current.auth.isAuthenticated).toBe(true);
    expect(localStorage.getItem("accessToken")).toBe(token);
  });

  it("keeps guest behaviour for a visitor who never signed in", async () => {
    const { result } = renderHook(useScreen, { wrapper: AuthProvider });
    await waitFor(() => expect(result.current.auth.isLoading).toBe(false));

    expect(await logFive(result.current.speaking.log)).toBe("guest");
    expect(getGuestSpeakingLogs()).toHaveLength(1);
  });
});
