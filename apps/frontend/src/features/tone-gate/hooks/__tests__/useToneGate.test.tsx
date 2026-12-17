/**
 * @file hooks/__tests__/useToneGate.test.tsx
 * @description Hook tests for `useToneGate` (Epic 31 Story 31-8; review fixes):
 * the final-drill `in_progress` outcome is retryable and returns the learner to
 * the last drill (never the confirm-pass dead end), and every transition to the
 * step-4 result screen drops the ephemeral take (F-02).
 */
import type { ReactNode } from "react";
import { act, renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { MemoryRouter } from "react-router-dom";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { PitchTake, PitchVerdict } from "shared/components";
import { server } from "src/mocks/server";
import { useToneGate } from "../useToneGate";
import type { ToneGateDrill } from "../../types";

const STATUS_URL = "http://localhost:3001/api/v1/tone-gate/status";
const DRILLS_URL = "http://localhost:3001/api/v1/tone-gate/drills";
const ATTEMPTS_URL = "http://localhost:3001/api/v1/tone-gate/attempts";
const PHASE_GATE_URL = "http://localhost:3001/api/v1/progression/phase-gate";

const PHASE_GATE = {
  id: "pg-guest",
  currentPhase: 1,
  phase1Passed: false,
  phase2Passed: false,
  phase3Passed: false,
  phase4Unlocked: false,
  qualificationScore: null,
  placedPhase: null,
  phase1Retention: null,
  phase2Retention: null,
  phase3Retention: null,
  gateCriteria: null,
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: "2026-01-01T00:00:00Z",
};

const VERDICT: PitchVerdict = {
  syllables: [
    { index: 0, tone: 1, verdict: "pass", label: "mā — high and level" },
    { index: 1, tone: 2, verdict: "pass", label: "má — rising" },
  ],
  summary: "Both syllables matched the target contour.",
};

const FAILING_PAIR = { id: "gate-02", pairText: "词2", tonePattern: "2+3" };

function makeDrill(index: number): ToneGateDrill {
  return {
    id: `gate-${String(index).padStart(2, "0")}`,
    chinese: `词${index}`,
    firstPinyin: `p${index}`,
    secondPinyin: `q${index}`,
    firstTone: 1,
    secondTone: 2,
    tonePattern: "1+2",
    audioRef: `audio/tone-gate/gate-${String(index).padStart(2, "0")}.mp3`,
  };
}

let takeCounter = 0;
function makeTake(): PitchTake {
  takeCounter += 1;
  return {
    takeId: `take-${takeCounter}`,
    audio: new Blob(["audio-bytes"], { type: "audio/webm" }),
    f0: [{ tMs: 0, hz: 200 }],
    durationMs: 800,
  };
}

function wrapper({ children }: { children: ReactNode }) {
  return <MemoryRouter initialEntries={["/learn/tone-gate"]}>{children}</MemoryRouter>;
}

async function readyHook() {
  const hook = renderHook(() => useToneGate(), { wrapper });
  await waitFor(() => expect(hook.result.current.loadState).toBe("ready"));
  return hook;
}

function advanceToDrills(result: { current: ReturnType<typeof useToneGate> }) {
  act(() => result.current.handleContinue());
  act(() => result.current.handleContinue());
  expect(result.current.step).toBe(3);
}

async function submitTake(
  result: { current: ReturnType<typeof useToneGate> },
  id: string,
): Promise<void> {
  act(() => result.current.handleTake(makeTake()));
  await waitFor(() => {
    expect(result.current.evaluating).toBe(false);
    expect(result.current.verdict).not.toBeNull();
  });
  // Keep the take id observed for assertions without relying on render internals.
  expect(result.current.take?.takeId).toBe(id);
}

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
beforeEach(() => {
  localStorage.clear();
  takeCounter = 0;
  server.use(
    http.get(PHASE_GATE_URL, () => HttpResponse.json(PHASE_GATE)),
    http.get(STATUS_URL, () => HttpResponse.json({ passed: false })),
    http.get(DRILLS_URL, () => HttpResponse.json([makeDrill(1), makeDrill(2)])),
    http.post(ATTEMPTS_URL, () => HttpResponse.json({ status: "in_progress", verdict: VERDICT })),
  );
});
afterEach(() => {
  server.resetHandlers();
  localStorage.clear();
});
afterAll(() => server.close());

describe("useToneGate — review fixes", () => {
  it("in_progress on the last drill: retryable step 4, take cleared, Retry returns to the last drill", async () => {
    let statusCalls = 0;
    server.use(
      http.get(STATUS_URL, () => {
        statusCalls += 1;
        return HttpResponse.json({ passed: false });
      }),
    );
    const { result } = await readyHook();
    advanceToDrills(result);

    await submitTake(result, "take-1");
    act(() => result.current.handleNextDrill());
    expect(result.current.drillIndex).toBe(1);
    expect(result.current.take).toBeNull();

    await submitTake(result, "take-2");
    act(() => result.current.handleNextDrill());

    expect(result.current.step).toBe(4);
    expect(result.current.outcome).toEqual({ status: "in_progress" });
    expect(result.current.take).toBeNull();
    expect(statusCalls).toBe(1);

    await act(async () => result.current.handleRetryDrills());
    expect(result.current.step).toBe(3);
    expect(result.current.drillIndex).toBe(1);
    expect(result.current.outcome).toBeNull();
    expect(result.current.take).toBeNull();
  });

  it("pass on the last drill: confirmPass transitions to step 4 and clears the take", async () => {
    let statusCalls = 0;
    server.use(
      http.get(STATUS_URL, () => {
        statusCalls += 1;
        return HttpResponse.json({ passed: statusCalls > 1 });
      }),
      http.post(ATTEMPTS_URL, () => HttpResponse.json({ status: "passed", verdict: VERDICT })),
    );
    const { result } = await readyHook();
    advanceToDrills(result);

    await submitTake(result, "take-1");
    act(() => result.current.handleNextDrill());
    expect(result.current.drillIndex).toBe(1);

    await submitTake(result, "take-2");
    act(() => result.current.handleNextDrill());

    await waitFor(() => expect(result.current.step).toBe(4));
    expect(result.current.outcome).toEqual({ status: "passed" });
    expect(result.current.take).toBeNull();
  });

  it("retry on the last drill: step 4 keeps the retry outcome and clears the take", async () => {
    server.use(
      http.post(ATTEMPTS_URL, () =>
        HttpResponse.json({ status: "retry", verdict: VERDICT, failingPairs: [FAILING_PAIR] }),
      ),
    );
    const { result } = await readyHook();
    advanceToDrills(result);

    await submitTake(result, "take-1");
    act(() => result.current.handleNextDrill());
    await submitTake(result, "take-2");
    act(() => result.current.handleNextDrill());

    expect(result.current.step).toBe(4);
    expect(result.current.outcome).toEqual({ status: "retry", failingPairs: [FAILING_PAIR] });
    expect(result.current.take).toBeNull();
  });

  it("self_check: transitions to step 4 and clears the take", async () => {
    server.use(
      http.post(ATTEMPTS_URL, () =>
        HttpResponse.json({ status: "self_check", nextStep: "Review the tone pairs." }),
      ),
    );
    const { result } = await readyHook();
    advanceToDrills(result);

    act(() => result.current.handleTake(makeTake()));
    await waitFor(() => expect(result.current.step).toBe(4));
    expect(result.current.outcome).toEqual({
      status: "self_check",
      nextStep: "Review the tone pairs.",
    });
    expect(result.current.take).toBeNull();
  });
});
