/**
 * @file apps/backend/src/modules/assistant/__tests__/daily-plan-rules.test.ts
 * @description Pure daily-plan rules (Epic 44 / Story 44-04): the rule scheduler (counts, the new-word cap, the cold
 *   start, the empty plan), the UTC-day helpers (the day and the TTL to the next UTC midnight, with the instant pinned)
 *   and the summary Guardian (plain English, no invented vocabulary, no foreign numbers, length bound).
 */
import { describe, it, expect } from "vitest";
import {
  DAILY_NEW_WORDS_TARGET,
  checkDailyPlanSummaryText,
  secondsUntilNextUtcMidnight,
  utcDayOf,
} from "../types/daily-plan.js";
import {
  dailyPlanTaskCount,
  isEmptyDailyPlan,
  scheduleDailyPlanTasks,
} from "../services/DailyPlanRuleScheduler.js";

describe("scheduleDailyPlanTasks (Story 44-04 rule scheduler)", () => {
  it("counts due reviews, caps new words at the target and gates made-for-you on studied vocabulary", () => {
    const tasks = scheduleDailyPlanTasks({
      reviewDueCount: 4,
      unstudiedWordCount: 40,
      hasStudiedVocabulary: true,
    });

    expect(tasks).toEqual([
      { kind: "review_due", count: 4, available: true },
      { kind: "new_words", count: DAILY_NEW_WORDS_TARGET, available: true },
      { kind: "made_for_you", count: null, available: true },
    ]);
  });

  it("schedules only the unstudied words that remain when fewer than the target are left", () => {
    const tasks = scheduleDailyPlanTasks({
      reviewDueCount: 0,
      unstudiedWordCount: 2,
      hasStudiedVocabulary: true,
    });

    expect(dailyPlanTaskCount(tasks, "new_words")).toBe(2);
    expect(dailyPlanTaskCount(tasks, "review_due")).toBe(0);
  });

  it("returns the empty plan on cold start: no studied set and nothing due", () => {
    const tasks = scheduleDailyPlanTasks({
      reviewDueCount: 0,
      unstudiedWordCount: 300,
      hasStudiedVocabulary: false,
    });

    expect(isEmptyDailyPlan(tasks)).toBe(true);
    expect(dailyPlanTaskCount(tasks, "new_words")).toBe(0);
  });

  it("is not empty when reviews are due even with no studied set", () => {
    const tasks = scheduleDailyPlanTasks({
      reviewDueCount: 1,
      unstudiedWordCount: 0,
      hasStudiedVocabulary: false,
    });

    expect(isEmptyDailyPlan(tasks)).toBe(false);
    expect(tasks.find((task) => task.kind === "made_for_you")?.available).toBe(false);
  });

  it("rejects a negative or non-integer count with a Failed to schedule daily plan message", () => {
    expect(() =>
      scheduleDailyPlanTasks({
        reviewDueCount: -1,
        unstudiedWordCount: 0,
        hasStudiedVocabulary: false,
      }),
    ).toThrow(/Failed to schedule daily plan: reviewDueCount/);
    expect(() =>
      scheduleDailyPlanTasks({
        reviewDueCount: 1.5,
        unstudiedWordCount: 0,
        hasStudiedVocabulary: false,
      }),
    ).toThrow(/Failed to schedule daily plan/);
  });
});

describe("UTC-day helpers (Story 44-04 cache key and TTL)", () => {
  it("reads the day in UTC, not the local zone", () => {
    expect(utcDayOf(new Date("2026-12-21T23:30:00.000Z"))).toBe("2026-12-21");
    expect(utcDayOf(new Date("2026-12-22T00:00:00.000Z"))).toBe("2026-12-22");
  });

  it("counts whole seconds to the next UTC midnight, never less than 1", () => {
    expect(secondsUntilNextUtcMidnight(new Date("2026-12-21T23:59:30.000Z"))).toBe(30);
    expect(secondsUntilNextUtcMidnight(new Date("2026-12-21T00:00:00.000Z"))).toBe(86_400);
    expect(secondsUntilNextUtcMidnight(new Date("2026-12-21T23:59:59.500Z"))).toBe(1);
  });
});

describe("checkDailyPlanSummaryText (Story 44-04 summary Guardian)", () => {
  const allowed: ReadonlySet<string> = new Set(["3", "5"]);

  it("returns the sanitized plain-English line when every rule passes", () => {
    expect(
      checkDailyPlanSummaryText("  You have 3 reviews and 5 new words today.  ", allowed),
    ).toBe("You have 3 reviews and 5 new words today.");
  });

  it("strips markup and unsafe characters without rejecting the line", () => {
    expect(checkDailyPlanSummaryText("<b>Review 3 items</b> today", allowed)).toBe(
      "Review 3 items today",
    );
  });

  it("rejects blank text", () => {
    expect(checkDailyPlanSummaryText("   ", allowed)).toBeNull();
  });

  it("rejects text longer than the summary bound", () => {
    expect(checkDailyPlanSummaryText("a".repeat(201), allowed)).toBeNull();
  });

  it("rejects Chinese characters (invented vocabulary)", () => {
    expect(checkDailyPlanSummaryText("学习 3 reviews", allowed)).toBeNull();
  });

  it("rejects a number outside the rule plan's counts", () => {
    expect(checkDailyPlanSummaryText("You have 4 reviews today.", allowed)).toBeNull();
  });

  it("rejects identifier-shaped tokens such as a content id", () => {
    expect(checkDailyPlanSummaryText("Practise word_abc123 today.", allowed)).toBeNull();
  });

  it("keeps ordinary words of any length in the summary", () => {
    expect(checkDailyPlanSummaryText("Practise your reviews before tomorrow.", allowed)).toBe(
      "Practise your reviews before tomorrow.",
    );
  });
});
