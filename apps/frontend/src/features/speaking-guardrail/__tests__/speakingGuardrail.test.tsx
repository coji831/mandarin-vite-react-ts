/**
 * @file __tests__/speakingGuardrail.test.tsx
 * @description MSW integration tests for the speaking-guardrail data layer
 * (Epic 37 Story 37-4): service calls, guest no-write (AC3), offline replay,
 * duplicate replay as success, status failure keeps the last value.
 */
import { renderHook, act, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { ROUTE_PATTERNS } from "@mandarin/shared-constants";
import { server } from "src/mocks/server";
import {
  fetchSpeakingStatus,
  getGuestWeekMinutes,
  listPendingLogs,
  postSpeakingLog,
  putSpeakingTarget,
  useSpeakingStatus,
  enqueuePendingLog,
  flushPendingLogs,
} from "..";
import { useLogSpeaking } from "../hooks/useLogSpeaking";
import { useSpeakingWords } from "../hooks/useSpeakingWords";
import { pendingLogStorageKey } from "../stores/pendingLogQueue";
import { pendingWordStorageKey } from "../stores/pendingWordQueue";
import type { SpeakingLogRequest, SpeakingLogResponse, SpeakingStatus } from "..";

const BASE = "http://localhost:3001/api";
const STATUS_URL = `${BASE}${ROUTE_PATTERNS.speakingStatus}`;
const LOG_URL = `${BASE}${ROUTE_PATTERNS.speakingLog}`;
const TARGET_URL = `${BASE}${ROUTE_PATTERNS.speakingTarget}`;

const STATUS: SpeakingStatus = {
  isoWeekKey: "2026-W50",
  weekMinutes: 45,
  targetMinutes: 120,
  consecutiveZeroWeeks: 0,
  guardrailActive: false,
  belowPace: false,
  paceMinutes: 60,
  tutorLinks: [],
};

const USER_A = "user-a";
const USER_B = "user-b";

const entry = (id: string): SpeakingLogRequest => ({
  clientLogId: id,
  sessionType: "prompt",
  durationMinutes: 15,
  completedAt: "2026-12-14T10:00:00.000Z",
});

const logResponse = (req: SpeakingLogRequest, replayed = false): SpeakingLogResponse => ({
  id: `row-${req.clientLogId}`,
  ...req,
  isoWeekKey: "2026-W51",
  replayed,
});

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe("speakingGuardrailService", () => {
  it("reads status, posts a log and puts a target", async () => {
    let putBody: unknown;
    server.use(
      http.get(STATUS_URL, () => HttpResponse.json(STATUS)),
      http.post(LOG_URL, async ({ request }) =>
        HttpResponse.json(logResponse((await request.json()) as SpeakingLogRequest)),
      ),
      http.put(TARGET_URL, async ({ request }) => {
        putBody = await request.json();
        return HttpResponse.json({ targetMinutes: 200 });
      }),
    );

    expect(await fetchSpeakingStatus()).toEqual(STATUS);
    expect((await postSpeakingLog(entry("a"))).replayed).toBe(false);
    expect(await putSpeakingTarget(200)).toEqual({ targetMinutes: 200 });
    expect(putBody).toEqual({ targetMinutes: 200 });
  });
});

describe("useLogSpeaking", () => {
  it("AC3: a guest log makes no network request and stays in sessionStorage", async () => {
    const calls: string[] = [];
    server.events.on("request:start", ({ request }) => calls.push(request.url));
    const { result } = renderHook(() => useLogSpeaking({ isGuest: true, userId: null }));

    let outcome;
    await act(async () => {
      outcome = await result.current.log({ sessionType: "prompt", durationMinutes: 15 });
    });

    expect(outcome).toBe("guest");
    expect(calls).toEqual([]);
    expect(getGuestWeekMinutes()).toBe(15);
    expect(listPendingLogs(USER_A)).toEqual([]);
    server.events.removeAllListeners();
  });

  it("does not queue a log the server rejects as invalid (400/422) and reports failed", async () => {
    for (const status of [400, 422]) {
      server.use(http.post(LOG_URL, () => HttpResponse.json({ message: "bad" }, { status })));
      const { result } = renderHook(() => useLogSpeaking({ isGuest: false, userId: USER_A }));
      let outcome;
      await act(async () => {
        outcome = await result.current.log({
          clientLogId: `bad-${status}`,
          sessionType: "external",
          durationMinutes: 30,
        });
      });
      expect(outcome).toBe("failed");
      expect(listPendingLogs(USER_A)).toEqual([]);
    }
  });

  it("reports a refusal not worth retrying (an admin's 403) as failed and does not queue it", async () => {
    server.use(http.post(LOG_URL, () => HttpResponse.json({ code: "FORBIDDEN" }, { status: 403 })));
    const { result } = renderHook(() => useLogSpeaking({ isGuest: false, userId: USER_A }));
    let outcome: string | undefined;
    await act(async () => {
      outcome = await result.current.log({ sessionType: "external", durationMinutes: 5 });
    });
    expect(outcome).toBe("failed");
    expect(listPendingLogs(USER_A)).toEqual([]);
  });

  it("keeps minutes saved with an expired session, to send after sign-in", async () => {
    server.use(
      http.post(LOG_URL, () => HttpResponse.json({ code: "UNAUTHENTICATED" }, { status: 401 })),
    );
    const { result } = renderHook(() => useLogSpeaking({ isGuest: false, userId: USER_A }));
    let outcome: string | undefined;
    await act(async () => {
      outcome = await result.current.log({ sessionType: "prompt", durationMinutes: 5 });
    });
    expect(outcome).toBe("queued");
    expect(listPendingLogs(USER_A)).toHaveLength(1);
  });

  it("keeps a heard or said mark sent with an expired session", async () => {
    server.use(
      http.post(`${BASE}${ROUTE_PATTERNS.speakingWords}`, () =>
        HttpResponse.json({ code: "UNAUTHENTICATED" }, { status: 401 }),
      ),
    );
    const { result } = renderHook(() => useSpeakingWords({ isGuest: false, userId: USER_A }));
    act(() => result.current({ promptId: "goodbye", action: "said" }));
    await waitFor(() =>
      expect(localStorage.getItem(pendingWordStorageKey(USER_A))).toContain("goodbye"),
    );
  });

  it("stops replaying one account's queue when the account changes", async () => {
    let answer = () => {};
    const held = new Promise<void>((resolve) => (answer = resolve));
    const sent: string[] = [];
    server.use(
      http.post(LOG_URL, async ({ request }) => {
        const body = (await request.json()) as SpeakingLogRequest;
        sent.push(body.clientLogId);
        await held;
        return HttpResponse.json(logResponse(body));
      }),
    );
    enqueuePendingLog(USER_A, entry("a-1"));
    enqueuePendingLog(USER_A, entry("a-2"));
    const { rerender } = renderHook(({ userId }) => useLogSpeaking({ isGuest: false, userId }), {
      initialProps: { userId: USER_A },
    });
    await waitFor(() => expect(sent).toEqual(["a-1"]));

    rerender({ userId: USER_B });
    await act(async () => {
      answer();
      await new Promise((resolve) => setTimeout(resolve, 50));
    });
    expect(sent).toEqual(["a-1"]);
    expect(listPendingLogs(USER_A).map((e) => e.clientLogId)).toEqual(["a-2"]);
  });

  it("stops replaying one account's heard and said marks when the account changes", async () => {
    let answer = () => {};
    const held = new Promise<void>((resolve) => (answer = resolve));
    const sent: string[] = [];
    server.use(
      http.post(`${BASE}${ROUTE_PATTERNS.speakingWords}`, async ({ request }) => {
        sent.push(((await request.json()) as { promptId: string }).promptId);
        await held;
        return HttpResponse.json({ wordCount: 1 });
      }),
    );
    localStorage.setItem(
      pendingWordStorageKey(USER_A),
      JSON.stringify([
        { promptId: "goodbye", action: "said" },
        { promptId: "offer-tea", action: "said" },
      ]),
    );
    const { rerender } = renderHook(({ userId }) => useSpeakingWords({ isGuest: false, userId }), {
      initialProps: { userId: USER_A },
    });
    await waitFor(() => expect(sent).toEqual(["goodbye"]));

    rerender({ userId: USER_B });
    await act(async () => {
      answer();
      await new Promise((resolve) => setTimeout(resolve, 50));
    });
    expect(sent).toEqual(["goodbye"]);
    expect(localStorage.getItem(pendingWordStorageKey(USER_A))).toContain("offer-tea");
    expect(localStorage.getItem(pendingWordStorageKey(USER_A))).not.toContain("goodbye");
  });

  it("still queues a 5xx failure for replay", async () => {
    server.use(http.post(LOG_URL, () => HttpResponse.json({ message: "boom" }, { status: 503 })));
    const { result } = renderHook(() => useLogSpeaking({ isGuest: false, userId: USER_A }));
    let outcome;
    await act(async () => {
      outcome = await result.current.log({ sessionType: "prompt", durationMinutes: 15 });
    });
    expect(outcome).toBe("queued");
    expect(listPendingLogs(USER_A)).toHaveLength(1);
  });

  it("user B's session never flushes user A's queued entries", async () => {
    enqueuePendingLog(USER_A, entry("a-1"));
    const seen: string[] = [];
    server.use(
      http.post(LOG_URL, async ({ request }) => {
        const body = (await request.json()) as SpeakingLogRequest;
        seen.push(body.clientLogId);
        return HttpResponse.json(logResponse(body));
      }),
    );

    const { result } = renderHook(() => useLogSpeaking({ isGuest: false, userId: USER_B }));
    await act(async () => {
      await result.current.flush();
      window.dispatchEvent(new Event("online"));
    });

    expect(seen).toEqual([]);
    expect(result.current.pendingCount).toBe(0);
    expect(listPendingLogs(USER_A).map((e) => e.clientLogId)).toEqual(["a-1"]);
    expect(localStorage.getItem(pendingLogStorageKey(USER_B))).toBeNull();
  });

  it("queues offline logs under the signed-in user's key only", async () => {
    server.use(http.post(LOG_URL, () => HttpResponse.error()));
    const { result } = renderHook(() => useLogSpeaking({ isGuest: false, userId: USER_B }));
    await act(async () => {
      await result.current.log({ clientLogId: "b-1", sessionType: "prompt", durationMinutes: 15 });
    });
    expect(listPendingLogs(USER_B).map((e) => e.clientLogId)).toEqual(["b-1"]);
    expect(listPendingLogs(USER_A)).toEqual([]);
  });

  it("queues an offline log and replays it on the online event", async () => {
    server.use(http.post(LOG_URL, () => HttpResponse.error()));
    const { result } = renderHook(() => useLogSpeaking({ isGuest: false, userId: USER_A }));

    let outcome;
    await act(async () => {
      outcome = await result.current.log({
        clientLogId: "off-1",
        sessionType: "external",
        durationMinutes: 30,
      });
    });
    expect(outcome).toBe("queued");
    expect(listPendingLogs(USER_A).map((e) => e.clientLogId)).toEqual(["off-1"]);
    await waitFor(() => expect(result.current.pendingCount).toBe(1));

    const seen: string[] = [];
    server.use(
      http.post(LOG_URL, async ({ request }) => {
        const body = (await request.json()) as SpeakingLogRequest;
        seen.push(body.clientLogId);
        return HttpResponse.json(logResponse(body));
      }),
    );
    await act(async () => {
      window.dispatchEvent(new Event("online"));
    });
    await waitFor(() => expect(listPendingLogs(USER_A)).toEqual([]));
    expect(seen).toContain("off-1");
  });
});

describe("pendingLogQueue", () => {
  it("treats a duplicate replay (replayed: true) as success and removes it", async () => {
    enqueuePendingLog(USER_A, entry("dup-1"));
    enqueuePendingLog(USER_A, entry("dup-1"));
    expect(listPendingLogs(USER_A)).toHaveLength(1);
    server.use(
      http.post(LOG_URL, async ({ request }) =>
        HttpResponse.json(logResponse((await request.json()) as SpeakingLogRequest, true)),
      ),
    );

    const remaining = await flushPendingLogs(USER_A, postSpeakingLog);

    expect(remaining).toBe(0);
    expect(listPendingLogs(USER_A)).toEqual([]);
  });

  it("removes entries the server rejects for good (non-retryable 4xx)", async () => {
    for (const status of [400, 403, 404, 409, 410, 422]) {
      enqueuePendingLog(USER_A, entry(`drop-${status}`));
      server.use(http.post(LOG_URL, () => HttpResponse.json({ message: "no" }, { status })));
      expect(await flushPendingLogs(USER_A, postSpeakingLog)).toBe(0);
      expect(listPendingLogs(USER_A)).toEqual([]);
    }
  });

  it("keeps entries when the session has expired (401, or 403 INVALID_TOKEN)", async () => {
    for (const [status, code] of [
      [401, "UNAUTHENTICATED"],
      [403, "INVALID_TOKEN"],
    ] as const) {
      localStorage.clear();
      enqueuePendingLog(USER_A, entry(`auth-${status}`));
      server.use(http.post(LOG_URL, () => HttpResponse.json({ code }, { status })));
      expect(await flushPendingLogs(USER_A, postSpeakingLog)).toBe(1);
    }
  });

  it("keeps entries on 408, 429, 5xx and network errors", async () => {
    for (const status of [408, 429, 500, 503]) {
      localStorage.clear();
      enqueuePendingLog(USER_A, entry(`keep-${status}`));
      server.use(http.post(LOG_URL, () => HttpResponse.json({ message: "later" }, { status })));
      expect(await flushPendingLogs(USER_A, postSpeakingLog)).toBe(1);
    }
    localStorage.clear();
    enqueuePendingLog(USER_A, entry("keep-net"));
    server.use(http.post(LOG_URL, () => HttpResponse.error()));
    expect(await flushPendingLogs(USER_A, postSpeakingLog)).toBe(1);
  });

  it("flushing one user's queue leaves another user's entries alone", async () => {
    enqueuePendingLog(USER_A, entry("a-1"));
    enqueuePendingLog(USER_B, entry("b-1"));
    server.use(
      http.post(LOG_URL, async ({ request }) =>
        HttpResponse.json(logResponse((await request.json()) as SpeakingLogRequest)),
      ),
    );
    await flushPendingLogs(USER_B, postSpeakingLog);
    expect(listPendingLogs(USER_A)).toHaveLength(1);
    expect(listPendingLogs(USER_B)).toEqual([]);
  });

  it("keeps an entry when the replay fails", async () => {
    enqueuePendingLog(USER_A, entry("keep-1"));
    server.use(http.post(LOG_URL, () => HttpResponse.json({ error: "boom" }, { status: 500 })));

    expect(await flushPendingLogs(USER_A, postSpeakingLog)).toBe(1);
    expect(listPendingLogs(USER_A)).toHaveLength(1);
  });
});

describe("useSpeakingStatus", () => {
  it("keeps the last known value and does not throw when a refresh fails", async () => {
    server.use(http.get(STATUS_URL, () => HttpResponse.json(STATUS)));
    const { result } = renderHook(() => useSpeakingStatus({ isGuest: false }));
    await waitFor(() => expect(result.current.status).toEqual(STATUS));

    server.use(http.get(STATUS_URL, () => HttpResponse.json({ error: "x" }, { status: 500 })));
    await act(async () => {
      await result.current.refresh();
    });

    expect(result.current.hasError).toBe(true);
    expect(result.current.status).toEqual(STATUS);
  });

  it("a guest makes no status request", async () => {
    const calls: string[] = [];
    server.events.on("request:start", ({ request }) => calls.push(request.url));
    const { result } = renderHook(() => useSpeakingStatus({ isGuest: true }));
    await act(async () => {
      await result.current.refresh();
    });
    expect(calls).toEqual([]);
    expect(result.current.status).toBeNull();
    server.events.removeAllListeners();
  });
});
