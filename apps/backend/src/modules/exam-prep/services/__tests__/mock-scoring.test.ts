/**
 * @file apps/backend/src/modules/exam-prep/services/__tests__/mock-scoring.test.ts
 * @description Story 46-4 AC2 (scoring): a pure function of the answers, same input same score.
 */
import { describe, it, expect } from "vitest";
import { assembleMock } from "../mock-assembly.js";
import { scoreMock } from "../mock-scoring.js";
import { ExamAnswerError, type MockAnswer } from "../../types/index.js";
import { makePool } from "./test-pool.js";

const mock = assembleMock(makePool(40), { level: 1, part: "reading", seed: 11, count: 10 });
if (!mock) throw new Error("fixture mock must assemble");

const allCorrect: MockAnswer[] = mock.items.map((i) => ({
  itemId: i.itemId,
  optionId: i.correctOptionId,
}));

function wrongOption(itemIndex: number): string {
  const item = mock!.items[itemIndex]!;
  return item.options.find((o) => o.id !== item.correctOptionId)!.id;
}

describe("scoreMock (Story 46-4)", () => {
  it("scores all correct as 100", () => {
    const score = scoreMock(mock, allCorrect);
    expect(score).toMatchObject({ total: 10, correct: 10, unanswered: 0, scaledScore: 100 });
  });

  it("scores correct / total scaled to 0-100, unanswered counted wrong", () => {
    const answers = allCorrect.slice(0, 7);
    const score = scoreMock(mock, answers);
    expect(score).toMatchObject({ correct: 7, unanswered: 3, scaledScore: 70 });
    expect(score.results.filter((r) => r.selectedOptionId === null)).toHaveLength(3);
  });

  it("counts a wrong option as wrong and reports the key", () => {
    const answers: MockAnswer[] = [{ itemId: mock.items[0]!.itemId, optionId: wrongOption(0) }];
    const score = scoreMock(mock, answers);
    expect(score.correct).toBe(0);
    expect(score.scaledScore).toBe(0);
    expect(score.results[0]).toMatchObject({
      correct: false,
      correctOptionId: mock.items[0]!.correctOptionId,
    });
  });

  it("rounds the scaled score to an integer", () => {
    expect(scoreMock(mock, allCorrect.slice(0, 1)).scaledScore).toBe(10);
    const three = assembleMock(makePool(40), { level: 1, part: "reading", seed: 1, count: 3 })!;
    const one = [{ itemId: three.items[0]!.itemId, optionId: three.items[0]!.correctOptionId }];
    expect(scoreMock(three, one).scaledScore).toBe(33);
  });

  it("is deterministic: same input, same score, in any answer order", () => {
    const a = scoreMock(mock, allCorrect.slice(0, 6));
    const b = scoreMock(mock, allCorrect.slice(0, 6));
    const c = scoreMock(mock, [...allCorrect.slice(0, 6)].reverse());
    expect(b).toEqual(a);
    expect(c).toEqual(a);
  });

  it("rejects unknown items, unknown options and duplicate answers", () => {
    expect(() => scoreMock(mock, [{ itemId: "w_x", optionId: "a" }])).toThrow(ExamAnswerError);
    expect(() => scoreMock(mock, [{ itemId: mock.items[0]!.itemId, optionId: "z" }])).toThrow(
      ExamAnswerError,
    );
    expect(() => scoreMock(mock, [allCorrect[0]!, allCorrect[0]!])).toThrow(ExamAnswerError);
  });
});
