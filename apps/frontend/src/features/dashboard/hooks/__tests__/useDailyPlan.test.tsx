/**
 * @file hooks/__tests__/useDailyPlan.test.tsx
 * @description Hook tests for `useDailyPlan` (Epic 35 / Story 35-8): the
 * daily-plan state machine — loading → populated / no-track / gated / hidden /
 * error + retry — with MSW-mocked HTTP and the `degraded` flag exposed.
 *
 * `hidden` covers the guest lane (phase gate
 * or server `activeTrack`), and asserts that no queue request is issued when
 * the track is already known to be `fast_casual`.
 */
import type { ReactNode } from "react";
import { act, renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { AuthContext, type AuthContextValue, type User } from "features/auth";
import { server } from "src/mocks/server";
import { useDailyPlan } from "../useDailyPlan";
import {
  makeDegradedPlan,
  makeFastCasualPlan,
  makeNoTrackPlan,
  makePhaseGate,
  makeStandardPlan,
} from "../../__tests__/dailyPlanFixtures";

const PHASE_GATE_URL = "http://localhost:3001/api/v1/progression/phase-gate";
const STUDY_QUEUE_URL = "http://localhost:3001/api/v1/study/queue";

const USER: User = {
  id: "user-daily-plan",
  email: "learner@example.com",
  displayName: "Learner",
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: "2026-01-01T00:00:00Z",
};

const GUEST_AUTH: AuthContextValue = {
  user: null,
  isLoading: false,
  isAuthenticated: false,
  login: async () => {},
  register: async () => {},
  logout: async () => {},
  refreshTokens: async () => "guest-token",
};

const USER_AUTH: AuthContextValue = {
  ...GUEST_AUTH,
  user: USER,
  isAuthenticated: true,
};

function wrapperFor(auth: AuthContextValue) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return <AuthContext.Provider value={auth}>{children}</AuthContext.Provider>;
  };
}

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
beforeEach(() => {
  localStorage.clear();
  server.use(
    http.get(PHASE_GATE_URL, () => HttpResponse.json(makePhaseGate())),
    http.get(STUDY_QUEUE_URL, () => HttpResponse.json(makeStandardPlan())),
  );
});
afterEach(() => {
  server.resetHandlers();
  localStorage.clear();
});
afterAll(() => server.close());

describe("useDailyPlan", () => {
  it("starts in loading and resolves to populated for a standard_hsk plan", async () => {
    const { result } = renderHook(() => useDailyPlan(), {
      wrapper: wrapperFor(USER_AUTH),
    });

    expect(result.current.status).toBe("loading");

    await waitFor(() => expect(result.current.status).toBe("populated"));
    expect(result.current.plan?.activeTrack).toBe("standard_hsk");
    expect(result.current.plan?.bands).toHaveLength(3);
    expect(result.current.degraded).toBe(false);
    expect(result.current.errorMessage).toBeNull();
  });

  it("maps activeTrack: null to the no-track state", async () => {
    server.use(http.get(STUDY_QUEUE_URL, () => HttpResponse.json(makeNoTrackPlan())));

    const { result } = renderHook(() => useDailyPlan(), {
      wrapper: wrapperFor(USER_AUTH),
    });

    await waitFor(() => expect(result.current.status).toBe("no-track"));
    expect(result.current.plan?.activeTrack).toBeNull();
    expect(result.current.degraded).toBe(false);
  });

  it("maps 403 TONE_GATE_REQUIRED to the gated state", async () => {
    server.use(
      http.get(STUDY_QUEUE_URL, () =>
        HttpResponse.json(
          {
            code: "TONE_GATE_REQUIRED",
            message: "Failed to access gated study queue",
            requestId: "req-gated",
          },
          { status: 403 },
        ),
      ),
    );

    const { result } = renderHook(() => useDailyPlan(), {
      wrapper: wrapperFor(USER_AUTH),
    });

    await waitFor(() => expect(result.current.status).toBe("gated"));
    expect(result.current.errorMessage).toBeNull();
    expect(result.current.plan).toBeNull();
  });

  it("populates for a fast_casual phase gate from the server bands", async () => {
    server.use(
      http.get(PHASE_GATE_URL, () => HttpResponse.json(makePhaseGate({ track: "fast_casual" }))),
      http.get(STUDY_QUEUE_URL, () => HttpResponse.json(makeFastCasualPlan())),
    );

    const { result } = renderHook(() => useDailyPlan(), {
      wrapper: wrapperFor(USER_AUTH),
    });

    await waitFor(() => expect(result.current.status).toBe("populated"));
    expect(result.current.track).toBe("fast_casual");
    expect(result.current.plan?.bands.map((b) => b.ratio)).toEqual([0.8, 0.2]);
  });

  it("populates when the server answers activeTrack: fast_casual", async () => {
    server.use(http.get(STUDY_QUEUE_URL, () => HttpResponse.json(makeFastCasualPlan())));

    const { result } = renderHook(() => useDailyPlan(), {
      wrapper: wrapperFor(USER_AUTH),
    });

    await waitFor(() => expect(result.current.status).toBe("populated"));
  });

  it("hides for guests without requesting the queue", async () => {
    let queueCalls = 0;
    server.use(
      http.get(PHASE_GATE_URL, () =>
        HttpResponse.json(makePhaseGate({ isGuest: true, currentPhase: 1, track: null })),
      ),
      http.get(STUDY_QUEUE_URL, () => {
        queueCalls += 1;
        return HttpResponse.json(makeStandardPlan());
      }),
    );

    const { result } = renderHook(() => useDailyPlan(), {
      wrapper: wrapperFor(GUEST_AUTH),
    });

    await waitFor(() => expect(result.current.status).toBe("hidden"));
    expect(queueCalls).toBe(0);
  });

  it("maps a failed request to error and retry re-runs it to populated", async () => {
    let calls = 0;
    server.use(
      http.get(STUDY_QUEUE_URL, () => {
        calls += 1;
        if (calls === 1) {
          return HttpResponse.json(
            { code: "LOAD_FAILED", message: "Failed to load study queue", requestId: "req-1" },
            { status: 500 },
          );
        }
        return HttpResponse.json(makeStandardPlan());
      }),
    );

    const { result } = renderHook(() => useDailyPlan(), {
      wrapper: wrapperFor(USER_AUTH),
    });

    await waitFor(() => expect(result.current.status).toBe("error"));
    expect(result.current.errorMessage).toBe("Failed to load study queue");
    expect(result.current.plan).toBeNull();

    act(() => result.current.retry());

    await waitFor(() => expect(result.current.status).toBe("populated"));
    expect(calls).toBe(2);
    expect(result.current.errorMessage).toBeNull();
  });

  it("falls back to a stable message on network failure", async () => {
    server.use(http.get(STUDY_QUEUE_URL, () => HttpResponse.error()));

    const { result } = renderHook(() => useDailyPlan(), {
      wrapper: wrapperFor(USER_AUTH),
    });

    await waitFor(() => expect(result.current.status).toBe("error"));
    expect(result.current.errorMessage).toBe("We could not load today's plan. Try again.");
  });

  it("exposes the server degraded flag", async () => {
    server.use(http.get(STUDY_QUEUE_URL, () => HttpResponse.json(makeDegradedPlan())));

    const { result } = renderHook(() => useDailyPlan(), {
      wrapper: wrapperFor(USER_AUTH),
    });

    await waitFor(() => expect(result.current.status).toBe("populated"));
    expect(result.current.degraded).toBe(true);
    expect(result.current.plan?.bands.map((band) => band.ratio)).toEqual([0.5, 0.5, 0]);
  });

  it("stays loading while the phase gate is in flight", () => {
    server.use(http.get(PHASE_GATE_URL, () => new Promise(() => {})));

    const { result } = renderHook(() => useDailyPlan(), {
      wrapper: wrapperFor(USER_AUTH),
    });

    expect(result.current.status).toBe("loading");
  });
});
