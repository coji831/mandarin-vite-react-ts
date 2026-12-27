/**
 * @file apps/backend/src/modules/assistant/__tests__/DailyStepListService.test.ts
 * @description Daily step list tests (Epic 51 / Story 51-2). The pure rule (`buildDailyStepList`): the fixed per-step
 *   estimates, the plain sum, the skipped zero-count steps and `made_for_you` never listed. The service with fakes: the
 *   guest path makes no read, a cold start is the empty list, and a learner's counts run through the shared scheduler.
 */
import { describe, it, expect, vi } from "vitest";
import type { ContentDailyPlanTask } from "@mandarin/shared-types";
import {
  DAILY_STEP_ESTIMATE_MINUTES,
  EMPTY_DAILY_STEP_LIST,
  buildDailyStepList,
} from "../types/daily-step-list.js";
import { DailyStepListService } from "../services/DailyStepListService.js";
import type { AIUsageContext } from "../../ai/types/ai-usage.js";

const USER_ACTOR: AIUsageContext = { userId: "user-1", guestKey: null, idempotencyKey: "req-1" };
const GUEST_ACTOR: AIUsageContext = {
  userId: null,
  guestKey: "guest-hash",
  idempotencyKey: "req-2",
};

describe("buildDailyStepList (Story 51-2 rule)", () => {
  it("uses one fixed estimate per step kind", () => {
    expect(DAILY_STEP_ESTIMATE_MINUTES).toEqual({ review_due: 8, new_words: 4 });
  });

  it("lists both steps with their fixed estimates and sums them without rounding", () => {
    const tasks: ContentDailyPlanTask[] = [
      { kind: "review_due", count: 14, available: true },
      { kind: "new_words", count: 5, available: true },
      { kind: "made_for_you", count: null, available: true },
    ];

    expect(buildDailyStepList(tasks)).toEqual({
      steps: [
        { kind: "review_due", count: 14, estimateMinutes: 8 },
        { kind: "new_words", count: 5, estimateMinutes: 4 },
      ],
      totalEstimateMinutes: 12,
    });
  });

  it("omits a step whose count is zero or whose task is unavailable", () => {
    const tasks: ContentDailyPlanTask[] = [
      { kind: "review_due", count: 0, available: false },
      { kind: "new_words", count: 3, available: true },
      { kind: "made_for_you", count: null, available: true },
    ];

    expect(buildDailyStepList(tasks)).toEqual({
      steps: [{ kind: "new_words", count: 3, estimateMinutes: 4 }],
      totalEstimateMinutes: 4,
    });
  });

  it("returns the empty list when no step is due", () => {
    const tasks: ContentDailyPlanTask[] = [
      { kind: "review_due", count: 0, available: false },
      { kind: "new_words", count: 0, available: false },
      { kind: "made_for_you", count: null, available: false },
    ];

    expect(buildDailyStepList(tasks)).toEqual(EMPTY_DAILY_STEP_LIST);
  });
});

describe("DailyStepListService (Story 51-2)", () => {
  function makeService(options: {
    reviewDue?: number;
    hsk12Ids?: string[];
    studiedKeys?: string[];
  }) {
    const countDue = vi.fn(async () => options.reviewDue ?? 0);
    const findHsk12WordIds = vi.fn(async () => options.hsk12Ids ?? []);
    const load = vi.fn(async () => new Set(options.studiedKeys ?? []));
    const service = new DailyStepListService({
      reviews: { countDue },
      wordPool: { findHsk12WordIds },
      studiedSet: { load },
    });
    return { service, countDue, findHsk12WordIds, load };
  }

  it("returns the empty list to a guest with no read", async () => {
    const { service, countDue, findHsk12WordIds, load } = makeService({ reviewDue: 9 });

    await expect(service.getStepList(GUEST_ACTOR)).resolves.toEqual(EMPTY_DAILY_STEP_LIST);

    expect(load).not.toHaveBeenCalled();
    expect(countDue).not.toHaveBeenCalled();
    expect(findHsk12WordIds).not.toHaveBeenCalled();
  });

  it("returns the empty list on a cold start (no studied vocabulary, nothing due)", async () => {
    const { service } = makeService({ reviewDue: 0, hsk12Ids: ["w-a", "w-b"], studiedKeys: [] });

    await expect(service.getStepList(USER_ACTOR)).resolves.toEqual(EMPTY_DAILY_STEP_LIST);
  });

  it("lists the due review step and the capped new-word step for a learner", async () => {
    const { service, countDue } = makeService({
      reviewDue: 14,
      hsk12Ids: ["w-hello", "w-a", "w-b", "w-c", "w-d", "w-e", "w-f"],
      studiedKeys: ["word:w-hello", "grammar:gr_0001"],
    });

    await expect(service.getStepList(USER_ACTOR)).resolves.toEqual({
      steps: [
        { kind: "review_due", count: 14, estimateMinutes: 8 },
        { kind: "new_words", count: 5, estimateMinutes: 4 },
      ],
      totalEstimateMinutes: 12,
    });
    expect(countDue).toHaveBeenCalledWith("user-1", "");
  });
});
