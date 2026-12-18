/**
 * @file services/__tests__/goalRouterService.test.ts
 * @description Integration tests for the goal-router decision service
 * (Story 30-4, Testing Trophy INTEGRATION tier: service + MSW + real apiClient).
 */
import { http, HttpResponse } from "msw";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { GoalAnswers, GoalDecisionResponse } from "@mandarin/shared-types";
import { server } from "src/mocks/server";
import {
  GOAL_ROUTER_STORAGE_KEY,
  buildGuestGoalChoice,
  readGuestGoalChoice,
  saveGuestGoalChoice,
} from "../goalRouterStorage";
import {
  buildGoalDecisionRequest,
  fetchLoopPreviews,
  persistGuestGoalChoice,
  submitGoalDecision,
} from "../goalRouterService";
import { makePreviewResponse } from "../../__tests__/loopPreviewFixtures";

const DECISIONS_URL = "http://localhost:3001/api/v1/goal-router/decisions";
const PREVIEW_URL = "http://localhost:3001/api/v1/goal-router/preview";

const CERTIFICATION_RESPONSE: GoalDecisionResponse = {
  track: "standard_hsk",
  previousTrack: null,
  changed: true,
  weeklyStudyHours: 7,
  syllabusPreference: "2025",
  goalObjective: "certification",
  historyEntryCreated: true,
};

const EVERYDAY_RESPONSE: GoalDecisionResponse = {
  track: "fast_casual",
  previousTrack: null,
  changed: true,
  weeklyStudyHours: 5,
  syllabusPreference: null,
  goalObjective: "everyday",
  historyEntryCreated: true,
};

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
beforeEach(() => localStorage.clear());
afterEach(() => {
  server.resetHandlers();
  localStorage.clear();
});
afterAll(() => server.close());

describe("buildGoalDecisionRequest", () => {
  it("includes the default syllabus for certification", () => {
    expect(
      buildGoalDecisionRequest({
        objective: "certification",
        horizon: "within_3m",
        handwriting: "some",
      }),
    ).toEqual({
      objective: "certification",
      horizon: "within_3m",
      handwriting: "some",
      syllabusPreference: "2025",
    });
  });

  it("omits syllabusPreference for everyday and not_sure", () => {
    const everyday = buildGoalDecisionRequest({
      objective: "everyday",
      horizon: "3_to_6m",
      handwriting: "avoid",
      syllabusPreference: "2025",
    });
    expect(everyday).toEqual({
      objective: "everyday",
      horizon: "3_to_6m",
      handwriting: "avoid",
    });
    expect(everyday).not.toHaveProperty("syllabusPreference");

    const notSure = buildGoalDecisionRequest({
      objective: "not_sure",
      horizon: "open",
      handwriting: "want",
    });
    expect(notSure).not.toHaveProperty("syllabusPreference");
  });
});

describe("submitGoalDecision", () => {
  it("POSTs the answers to the goal-router decisions route and returns the server decision", async () => {
    let body: unknown;
    server.use(
      http.post(DECISIONS_URL, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(EVERYDAY_RESPONSE);
      }),
    );

    const answers: GoalAnswers = {
      objective: "everyday",
      horizon: "3_to_6m",
      handwriting: "avoid",
    };
    const result = await submitGoalDecision(answers);

    expect(body).toEqual(answers);
    expect(result).toEqual(EVERYDAY_RESPONSE);
  });

  it("sends the default syllabus for certification", async () => {
    let body: Record<string, unknown> | undefined;
    server.use(
      http.post(DECISIONS_URL, async ({ request }) => {
        body = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json(CERTIFICATION_RESPONSE);
      }),
    );

    const result = await submitGoalDecision({
      objective: "certification",
      horizon: "within_3m",
      handwriting: "some",
    });

    expect(body).toMatchObject({
      objective: "certification",
      horizon: "within_3m",
      handwriting: "some",
      syllabusPreference: "2025",
    });
    expect(result.syllabusPreference).toBe("2025");
  });

  it("propagates server errors without inventing a decision", async () => {
    server.use(
      http.post(DECISIONS_URL, () =>
        HttpResponse.json(
          { code: "UPDATE_FAILED", message: "Failed to update learner track", requestId: "req-1" },
          { status: 500 },
        ),
      ),
    );

    await expect(
      submitGoalDecision({
        objective: "everyday",
        horizon: "open",
        handwriting: "avoid",
      }),
    ).rejects.toMatchObject({ status: 500 });
  });
});

describe("fetchLoopPreviews (read-only preview)", () => {
  it("GETs the goal-router preview route and returns the server slots without writing", async () => {
    let posts = 0;
    server.use(
      http.get(PREVIEW_URL, () => HttpResponse.json(makePreviewResponse())),
      http.post(DECISIONS_URL, () => {
        posts += 1;
        return HttpResponse.json({}, { status: 500 });
      }),
    );

    const result = await fetchLoopPreviews();

    expect(result.standardHsk?.track).toBe("standard_hsk");
    expect(result.fastCasual).toBeNull();
    expect(posts).toBe(0);
    expect(localStorage.length).toBe(0);
  });

  it("propagates a 500 LOAD_FAILED envelope without inventing a preview", async () => {
    server.use(
      http.get(PREVIEW_URL, () =>
        HttpResponse.json(
          { code: "LOAD_FAILED", message: "Failed to load loop preview", requestId: "req-1" },
          { status: 500 },
        ),
      ),
    );

    await expect(fetchLoopPreviews()).rejects.toMatchObject({ status: 500 });
  });
});

describe("persistGuestGoalChoice (sign-in handoff)", () => {
  it("persists the local guest choice through the router submit and clears the local key", async () => {
    const choice = saveGuestGoalChoice({
      objective: "everyday",
      horizon: "3_to_6m",
      handwriting: "avoid",
    });

    let posted: unknown;
    server.use(
      http.post(DECISIONS_URL, async ({ request }) => {
        posted = await request.json();
        return HttpResponse.json(EVERYDAY_RESPONSE);
      }),
    );

    const result = await persistGuestGoalChoice(choice);

    expect(posted).toEqual({
      objective: "everyday",
      horizon: "3_to_6m",
      handwriting: "avoid",
    });
    expect(result).toEqual(EVERYDAY_RESPONSE);
    expect(localStorage.getItem(GOAL_ROUTER_STORAGE_KEY)).toBeNull();
    expect(readGuestGoalChoice()).toBeNull();
  });

  it("keeps the local guest choice intact when persistence fails", async () => {
    const choice = buildGuestGoalChoice({
      objective: "certification",
      horizon: "within_3m",
      handwriting: "some",
    });
    saveGuestGoalChoice(choice.answers);

    server.use(
      http.post(DECISIONS_URL, () =>
        HttpResponse.json(
          {
            code: "VALIDATION_ERROR",
            message: "Failed to validate goal answers",
            requestId: "req-2",
          },
          { status: 400 },
        ),
      ),
    );

    await expect(persistGuestGoalChoice(choice)).rejects.toMatchObject({ status: 400 });
    expect(readGuestGoalChoice()).toEqual(choice);
  });
});
