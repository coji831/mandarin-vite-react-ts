/**
 * @file apps/backend/src/prompts/__tests__/exam-prep-summary.test.ts
 * @description Exam-prep summary prompt v1 (Epic 46 / Story 46-8): identity, score-only input, the instruction that
 *   forbids other numbers and identifiers, and the output schema bound.
 */
import { describe, it, expect, vi } from "vitest";

vi.mock("../../shared/utils/logger", () => ({
  createLogger: vi.fn(() => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() })),
}));

import { resolvePrompt } from "../index.js";

describe("exam_prep_summary v1 (Story 46-8)", () => {
  const prompt = resolvePrompt("exam_prep_summary", {
    level: 2,
    correct: 26,
    total: 40,
    parts: [
      { part: "listening", correct: 14, total: 20 },
      { part: "reading", correct: 12, total: 20 },
    ],
    scaledScore: 65,
    passThreshold: 60,
  });

  it("resolves identity, task and schema name", () => {
    expect(prompt.id).toBe("exam_prep_summary");
    expect(prompt.version).toBe("v1");
    expect(prompt.task).toBe("exam_prep_summary");
    expect(prompt.schemaName).toBe("exam_prep_summary.v1");
  });

  it("carries only the level, the per-part split and score numbers", () => {
    expect(prompt.text).toContain("HSK level: 2");
    expect(prompt.text).toContain("Correct answers: 26 of 40");
    expect(prompt.text).toContain("Listening: 14 of 20");
    expect(prompt.text).toContain("Reading: 12 of 20");
    expect(prompt.text).toContain("Score: 65 percent");
    expect(prompt.text).toContain("Pass line: 60 percent");
  });

  it("forbids any other number, Chinese characters and identifiers", () => {
    expect(prompt.text).toContain("Use only the numbers given above");
    expect(prompt.text).toContain("any Chinese characters");
    expect(prompt.text).toContain("any identifier");
  });

  it("bounds the output schema", () => {
    expect(prompt.schema.safeParse({ summary: "ok" }).success).toBe(true);
    expect(prompt.schema.safeParse({ summary: "" }).success).toBe(false);
    expect(prompt.schema.safeParse({ summary: "x".repeat(201) }).success).toBe(false);
  });
});
