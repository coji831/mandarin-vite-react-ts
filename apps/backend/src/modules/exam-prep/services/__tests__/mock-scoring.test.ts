/**
 * @file apps/backend/src/modules/exam-prep/services/__tests__/mock-scoring.test.ts
 * @description Story 46-4 AC2 (scoring), reworked for epic 55: the 40 answers of one mock are scored together,
 *   with a per-part split (Listening x of 20, Reading y of 20). Pure: same input, same score.
 */
import { describe, it, expect } from "vitest";
import { assembleMock } from "../mock-assembly.js";
import { scoreMock } from "../mock-scoring.js";
import { ExamAnswerError, MOCK_ITEM_COUNT, type MockAnswer } from "../../types/index.js";
import { makePool } from "./test-pool.js";

const mock = assembleMock(makePool(40), { level: 1, seed: 11 });
if (!mock) throw new Error("fixture mock must assemble");

const allCorrect: MockAnswer[] = mock.items.map((i) => ({
  itemId: i.itemId,
  optionId: i.correctOptionId,
}));

function wrongOption(itemIndex: number): string {
  const item = mock!.items[itemIndex]!;
  return item.options.find((o) => o.id !== item.correctOptionId)!.id;
}

describe("scoreMock (Story 46-4, epic 55)", () => {
  it("scores all 40 correct as 100 with a 20-of-20 split per part", () => {
    const score = scoreMock(mock, allCorrect);
    expect(score).toMatchObject({
      total: MOCK_ITEM_COUNT,
      correct: MOCK_ITEM_COUNT,
      unanswered: 0,
      scaledScore: 100,
    });
    expect(score.parts).toEqual([
      { part: "listening", correct: 20, total: 20 },
      { part: "reading", correct: 20, total: 20 },
    ]);
  });

  it("splits the score per part: listening right, reading wrong", () => {
    const answers: MockAnswer[] = [
      ...allCorrect.slice(0, 20),
      ...mock.items
        .slice(20)
        .map((i) => ({ itemId: i.itemId, optionId: wrongOption(mock.items.indexOf(i)) })),
    ];
    const score = scoreMock(mock, answers);
    expect(score.correct).toBe(20);
    expect(score.parts).toEqual([
      { part: "listening", correct: 20, total: 20 },
      { part: "reading", correct: 0, total: 20 },
    ]);
  });

  it("scores correct / total scaled to 0-100, unanswered counted wrong", () => {
    const answers = allCorrect.slice(0, 10);
    const score = scoreMock(mock, answers);
    expect(score).toMatchObject({ correct: 10, unanswered: 30, scaledScore: 25 });
    expect(score.results.filter((r) => r.selectedOptionId === null)).toHaveLength(30);
  });

  it("counts a wrong option as wrong, reports the key and the item's part", () => {
    const answers: MockAnswer[] = [{ itemId: mock.items[0]!.itemId, optionId: wrongOption(0) }];
    const score = scoreMock(mock, answers);
    expect(score.correct).toBe(0);
    expect(score.scaledScore).toBe(0);
    expect(score.results[0]).toMatchObject({
      part: "listening",
      correct: false,
      correctOptionId: mock.items[0]!.correctOptionId,
    });
  });

  it("rounds the scaled score to an integer", () => {
    expect(scoreMock(mock, allCorrect.slice(0, 1)).scaledScore).toBe(3);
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
