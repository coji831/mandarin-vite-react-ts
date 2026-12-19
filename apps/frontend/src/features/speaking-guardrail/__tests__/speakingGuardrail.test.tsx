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
  useLogSpeaking,
  useSpeakingStatus,
  enqueuePendingLog,
  flushPendingLogs,
} from "..";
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
    const { result } = renderHook(() => useLogSpeaking({ isGuest: true }));

    let outcome;
    await act(async () => {
      outcome = await result.current.log({ sessionType: "prompt", durationMinutes: 15 });
    });

    expect(outcome).toBe("guest");
    expect(calls).toEqual([]);
    expect(getGuestWeekMinutes()).toBe(15);
    expect(listPendingLogs()).toEqual([]);
    server.events.removeAllListeners();
  });

  it("queues an offline log and replays it on the online event", async () => {
    server.use(http.post(LOG_URL, () => HttpResponse.error()));
    const { result } = renderHook(() => useLogSpeaking({ isGuest: false }));

    let outcome;
    await act(async () => {
      outcome = await result.current.log({
        clientLogId: "off-1",
        sessionType: "external",
        durationMinutes: 30,
      });
    });
    expect(outcome).toBe("queued");
    expect(listPendingLogs().map((e) => e.clientLogId)).toEqual(["off-1"]);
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
    await waitFor(() => expect(listPendingLogs()).toEqual([]));
    expect(seen).toContain("off-1");
  });
});

describe("pendingLogQueue", () => {
  it("treats a duplicate replay (replayed: true) as success and removes it", async () => {
    enqueuePendingLog(entry("dup-1"));
    enqueuePendingLog(entry("dup-1"));
    expect(listPendingLogs()).toHaveLength(1);
    server.use(
      http.post(LOG_URL, async ({ request }) =>
        HttpResponse.json(logResponse((await request.json()) as SpeakingLogRequest, true)),
      ),
    );

    const remaining = await flushPendingLogs(postSpeakingLog);

    expect(remaining).toBe(0);
    expect(listPendingLogs()).toEqual([]);
  });

  it("keeps an entry when the replay fails", async () => {
    enqueuePendingLog(entry("keep-1"));
    server.use(http.post(LOG_URL, () => HttpResponse.json({ error: "boom" }, { status: 500 })));

    expect(await flushPendingLogs(postSpeakingLog)).toBe(1);
    expect(listPendingLogs()).toHaveLength(1);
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
