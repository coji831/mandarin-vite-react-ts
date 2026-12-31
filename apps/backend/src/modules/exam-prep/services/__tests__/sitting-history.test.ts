/**
 * @file apps/backend/src/modules/exam-prep/services/__tests__/sitting-history.test.ts
 * @description Story 55-5: a sitting is a whole mock (both parts), its pass or fail is read at
 *   `PREDICTION_PASS_THRESHOLD` (60) over the whole mock, a legacy single-part row is never a
 *   complete mock, and the misses of one part keep their topic and answers.
 */
import { describe, it, expect } from "vitest";
import { buildSitting, groupBySitting, missesFor } from "../sitting-history.js";
import type { ExamAttemptView, MockItemResult } from "../../types/index.js";

function row(
  overrides: Partial<ExamAttemptView> & Pick<ExamAttemptView, "id" | "part">,
): ExamAttemptView {
  return {
    level: 1,
    score: 10,
    total: 20,
    scaledScore: 50,
    completedAt: "2026-12-30T10:00:00.000Z",
    sittingId: "s1",
    misses: [],
    ...overrides,
  };
}

describe("buildSitting (Story 55-5)", () => {
  it("passes a whole mock at exactly 60 percent of 40 items (24 correct)", () => {
    const sitting = buildSitting("s1", [
      row({ id: "a", part: "listening", score: 12 }),
      row({ id: "b", part: "reading", score: 12 }),
    ]);
    expect(sitting).toMatchObject({
      complete: true,
      total: 40,
      correct: 24,
      scaledScore: 60,
      passed: true,
    });
  });

  it("fails a whole mock just under 60 (23 of 40 scales to 57, the same rounding as the score)", () => {
    const sitting = buildSitting("s1", [
      row({ id: "a", part: "listening", score: 12 }),
      row({ id: "b", part: "reading", score: 11 }),
    ]);
    expect(sitting).toMatchObject({ complete: true, correct: 23, scaledScore: 57, passed: false });
  });

  it("gives a legacy single-part row no pass or fail", () => {
    const sitting = buildSitting("legacy-1", [row({ id: "legacy-1", part: "reading", score: 20 })]);
    expect(sitting).toMatchObject({ complete: false, passed: null, total: 20 });
    expect(sitting.parts.map((part) => part.part)).toEqual(["reading"]);
  });

  it("orders the parts listening then reading, whatever the row order", () => {
    const sitting = buildSitting("s1", [
      row({ id: "b", part: "reading" }),
      row({ id: "a", part: "listening" }),
    ]);
    expect(sitting.parts.map((part) => part.part)).toEqual(["listening", "reading"]);
  });
});

describe("groupBySitting (Story 55-5)", () => {
  it("groups rows by sitting id and keeps a legacy row on its own", () => {
    const groups = groupBySitting([
      row({ id: "a", part: "listening", sittingId: "s1" }),
      row({ id: "b", part: "reading", sittingId: "s1" }),
      row({ id: "legacy", part: "listening", sittingId: null }),
    ]);
    expect(groups.map((group) => [group.key, group.rows.length])).toEqual([
      ["s1", 2],
      ["legacy", 1],
    ]);
  });
});

describe("missesFor (Story 55-5)", () => {
  const results: MockItemResult[] = [
    {
      itemId: "reading:x",
      part: "reading",
      topic: null,
      correct: true,
      selectedOptionId: "a",
      correctOptionId: "a",
    },
    {
      itemId: "reading:y",
      part: "reading",
      topic: "measure words",
      correct: false,
      selectedOptionId: "b",
      correctOptionId: "d",
    },
    {
      itemId: "reading:z",
      part: "reading",
      topic: "telling the time",
      correct: false,
      selectedOptionId: null,
      correctOptionId: "c",
    },
    {
      itemId: "listening:q",
      part: "listening",
      topic: "numbers",
      correct: false,
      selectedOptionId: "a",
      correctOptionId: "b",
    },
  ];

  it("returns only the part's wrong and unanswered items, with topic and both answers", () => {
    expect(missesFor(results, "reading")).toEqual([
      { itemId: "reading:y", topic: "measure words", selectedOptionId: "b", correctOptionId: "d" },
      {
        itemId: "reading:z",
        topic: "telling the time",
        selectedOptionId: null,
        correctOptionId: "c",
      },
    ]);
  });
});
