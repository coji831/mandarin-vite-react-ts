/**
 * @file apps/backend/src/modules/exam-prep/services/mock-scoring.ts
 * @description Pure deterministic scoring for Epic 46 / Story 46-4: a function of the assembled
 *   mock and the answers only. Unanswered items count as wrong; the scaled score is
 *   `round(correct / total * 100)`.
 */
import {
  EXAM_PARTS,
  ExamAnswerError,
  MOCK_ITEMS_PER_PART,
  type AssembledMock,
  type MockAnswer,
  type MockItemResult,
  type MockPartScore,
  type MockScore,
} from "../types/index.js";
import { mockIdFor } from "./mock-assembly.js";

/** Score the whole mock (both parts) from one answer set; the per-part split is `parts`. */
export function scoreMock(mock: AssembledMock, answers: readonly MockAnswer[]): MockScore {
  const byItem = new Map<string, AssembledMock["items"][number]>();
  for (const item of mock.items) byItem.set(item.itemId, item);

  const selected = new Map<string, string>();
  for (const answer of answers) {
    const item = byItem.get(answer.itemId);
    if (!item) throw new ExamAnswerError(`Unknown item ${answer.itemId}`);
    if (selected.has(answer.itemId)) throw new ExamAnswerError(`Duplicate item ${answer.itemId}`);
    if (!item.options.some((option) => option.id === answer.optionId)) {
      throw new ExamAnswerError(`Unknown option ${answer.optionId} for item ${answer.itemId}`);
    }
    selected.set(answer.itemId, answer.optionId);
  }

  const results: MockItemResult[] = mock.items.map((item) => {
    const selectedOptionId = selected.get(item.itemId) ?? null;
    return {
      itemId: item.itemId,
      part: item.part,
      topic: item.topic,
      correct: selectedOptionId === item.correctOptionId,
      selectedOptionId,
      correctOptionId: item.correctOptionId,
    };
  });

  const parts: MockPartScore[] = EXAM_PARTS.map((part) => {
    const partResults = results.filter((result) => result.part === part);
    return {
      part,
      correct: partResults.filter((result) => result.correct).length,
      total: MOCK_ITEMS_PER_PART,
    };
  });

  const total = results.length;
  const correct = results.filter((result) => result.correct).length;
  return {
    mockId: mockIdFor(mock.level, mock.seed),
    level: mock.level,
    seed: mock.seed,
    total,
    correct,
    unanswered: total - selected.size,
    scaledScore: total === 0 ? 0 : Math.round((correct / total) * 100),
    parts,
    results,
  };
}
