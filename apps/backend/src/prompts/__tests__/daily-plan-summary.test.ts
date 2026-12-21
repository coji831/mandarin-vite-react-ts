/**
 * @file apps/backend/src/prompts/__tests__/daily-plan-summary.test.ts
 * @description Daily-plan summary prompt v1 (Epic 44 / Story 44-04): identity, the counts-only input, the instruction
 *   that forbids other numbers and identifiers, and the output schema bound.
 */
import { describe, it, expect, vi } from "vitest";

vi.mock("../../shared/utils/logger", () => ({
  createLogger: vi.fn(() => ({
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    debug: vi.fn(),
  })),
}));

import { resolvePrompt } from "../index.js";

describe("daily_plan_summary v1 (Story 44-04)", () => {
  const prompt = resolvePrompt("daily_plan_summary", {
    reviewDueCount: 3,
    newWordsCount: 5,
    madeForYouAvailable: true,
  });

  it("resolves identity, task and schema name", () => {
    expect(prompt.id).toBe("daily_plan_summary");
    expect(prompt.version).toBe("v1");
    expect(prompt.task).toBe("daily_plan_summary");
    expect(prompt.schemaName).toBe("daily_plan_summary.v1");
  });

  it("carries only the rule plan's counts and the availability flag", () => {
    expect(prompt.text).toContain("Review items due today: 3");
    expect(prompt.text).toContain("New words scheduled today: 5");
    expect(prompt.text).toContain("A Made-for-You lesson is available today.");
  });

  it("forbids any other number, Chinese characters and identifiers", () => {
    expect(prompt.text).toContain("Use only the numbers given above");
    expect(prompt.text).toContain("any Chinese characters");
    expect(prompt.text).toContain("any identifier");
  });

  it("states the unavailable Made-for-You line when the lesson cannot be built", () => {
    const none = resolvePrompt("daily_plan_summary", {
      reviewDueCount: 0,
      newWordsCount: 0,
      madeForYouAvailable: false,
    });
    expect(none.text).toContain("No Made-for-You lesson is available today.");
  });

  it("validates the { summary } output and rejects an over-long line", () => {
    expect(prompt.schema.safeParse({ summary: "You have 3 reviews today." }).success).toBe(true);
    expect(prompt.schema.safeParse({ summary: "" }).success).toBe(false);
    expect(prompt.schema.safeParse({ summary: "a".repeat(201) }).success).toBe(false);
    expect(prompt.schema.safeParse({ text: "x" }).success).toBe(false);
  });
});
