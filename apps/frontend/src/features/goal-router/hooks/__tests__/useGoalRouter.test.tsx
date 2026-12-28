/**
 * @file hooks/__tests__/useGoalRouter.test.tsx
 * @description Hook tests for `useGoalRouter` (Epic 30 Stories 30-4, 30-5):
 * the immediate authenticated handoff offer, the edited-draft branch (handoff
 * is suppressed and the current draft is POSTed on a normal registered
 * commit, with the device-local key cleared on success), and retry state
 * restoration after a failed handoff write.
 */
import type { ReactNode } from "react";
import { act, renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { AuthContext, type AuthContextValue, type User } from "features/auth";
import { server } from "src/mocks/server";
import {
  GOAL_ROUTER_STORAGE_KEY,
  readGuestGoalChoice,
  saveGuestGoalChoice,
} from "../../services/goalRouterStorage";
import { useGoalRouter } from "../useGoalRouter";

const PHASE_GATE_URL = "http://localhost:3001/api/v1/progression/phase-gate";
const DECISIONS_URL = "http://localhost:3001/api/v1/goal-router/decisions";

const USER: User = {
  id: "user-goal-router",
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
  register: async () => ({
    id: "u-test",
    email: "test@example.com",
    displayName: null,
    createdAt: "",
    updatedAt: "",
  }),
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
    http.get(PHASE_GATE_URL, () =>
      HttpResponse.json({
        id: "pg-user",
        currentPhase: 4,
        phase1Passed: true,
        phase2Passed: true,
        phase3Passed: true,
        phase4Unlocked: true,
        qualificationScore: 90,
        placedPhase: null,
        phase1Retention: 92,
        phase2Retention: 88,
        phase3Retention: 89,
        gateCriteria: null,
        createdAt: "2026-01-01T00:00:00Z",
        updatedAt: "2026-01-01T00:00:00Z",
      }),
    ),
  );
});
afterEach(() => {
  server.resetHandlers();
  localStorage.clear();
});
afterAll(() => server.close());

describe("useGoalRouter", () => {
  it("suppresses handoff for an edited draft, POSTs the draft, and clears the local key", async () => {
    saveGuestGoalChoice({
      objective: "everyday",
      horizon: "3_to_6m",
      handwriting: "avoid",
    });

    let postedBody: unknown;
    server.use(
      http.post(DECISIONS_URL, async ({ request }) => {
        postedBody = await request.json();
        return HttpResponse.json({
          track: "standard_hsk",
          previousTrack: null,
          changed: true,
          weeklyStudyHours: 7,
          syllabusPreference: "2025",
          goalObjective: "certification",
          historyEntryCreated: true,
        });
      }),
    );

    const { result } = renderHook(() => useGoalRouter(), {
      wrapper: wrapperFor(USER_AUTH),
    });

    expect(result.current.step).toBe(4);
    expect(result.current.handoffChoice?.track).toBe("fast_casual");
    expect(result.current.decision?.track).toBe("fast_casual");

    act(() => result.current.selectObjective("certification"));

    expect(result.current.handoffChoice).toBeNull();
    expect(result.current.decision?.track).toBe("standard_hsk");
    const previewTrack = result.current.decision?.track;

    act(() => result.current.handleCommit());

    await waitFor(() => expect(result.current.outcome.kind).toBe("committed"));
    expect(postedBody).toEqual({
      objective: "certification",
      horizon: "3_to_6m",
      handwriting: "avoid",
      syllabusPreference: "2025",
    });
    if (result.current.outcome.kind === "committed") {
      expect(result.current.outcome.response.track).toBe(previewTrack);
    }
    expect(localStorage.getItem(GOAL_ROUTER_STORAGE_KEY)).toBeNull();
    expect(readGuestGoalChoice()).toBeNull();
  });

  it("restores the handoff retry target and clears the local key once the retry succeeds", async () => {
    saveGuestGoalChoice({
      objective: "everyday",
      horizon: "3_to_6m",
      handwriting: "avoid",
    });

    let calls = 0;
    let postedBody: unknown;
    server.use(
      http.post(DECISIONS_URL, async ({ request }) => {
        calls += 1;
        postedBody = await request.json();
        if (calls === 1) {
          return HttpResponse.json(
            {
              code: "UPDATE_FAILED",
              message: "Failed to update learner track",
              requestId: "req-1",
            },
            { status: 500 },
          );
        }
        return HttpResponse.json({
          track: "fast_casual",
          previousTrack: null,
          changed: true,
          weeklyStudyHours: 5,
          syllabusPreference: null,
          goalObjective: "everyday",
          historyEntryCreated: true,
        });
      }),
    );

    const { result } = renderHook(() => useGoalRouter(), {
      wrapper: wrapperFor(USER_AUTH),
    });

    expect(result.current.step).toBe(4);
    expect(result.current.handoffChoice?.track).toBe("fast_casual");

    act(() => result.current.handleHandoffSave());

    await waitFor(() => expect(result.current.outcome.kind).toBe("error"));
    expect(result.current.outcome).toEqual({ kind: "error", target: "handoff" });
    expect(result.current.draft).toEqual({
      objective: "everyday",
      horizon: "3_to_6m",
      handwriting: "avoid",
    });
    expect(result.current.handoffChoice?.track).toBe("fast_casual");
    expect(localStorage.getItem(GOAL_ROUTER_STORAGE_KEY)).not.toBeNull();
    expect(result.current.submitting).toBe(false);

    act(() => result.current.handleRetry());

    await waitFor(() => expect(result.current.outcome.kind).toBe("committed"));
    expect(calls).toBe(2);
    expect(postedBody).toEqual({
      objective: "everyday",
      horizon: "3_to_6m",
      handwriting: "avoid",
    });
    expect(localStorage.getItem(GOAL_ROUTER_STORAGE_KEY)).toBeNull();
    expect(result.current.handoffChoice).toBeNull();
  });
});
