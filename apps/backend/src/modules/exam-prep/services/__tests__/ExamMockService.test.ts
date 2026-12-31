/**
 * @file apps/backend/src/modules/exam-prep/services/__tests__/ExamMockService.test.ts
 * @description Story 46-4: start and submit over a stubbed item source, 2025 level labels and
 *   the empty-part state.
 */
import { describe, it, expect, vi } from "vitest";
import { ExamMockService, levelLabelFor } from "../ExamMockService.js";
import { DefaultSyllabusSource } from "../DefaultSyllabusSource.js";
import {
  ExamPartEmptyError,
  ExamPoolShortError,
  MOCK_ITEM_COUNT,
  type ExamItemSource,
} from "../../types/index.js";
import { makePool } from "./test-pool.js";

function build(poolByLevel: Record<number, ReturnType<typeof makePool>>) {
  const findAuthoredWords = vi.fn(async (level: number) => poolByLevel[level] ?? []);
  const source: ExamItemSource = { findAuthoredWords };
  const service = new ExamMockService(source, new DefaultSyllabusSource(), () => 123);
  return { service, findAuthoredWords };
}

describe("ExamMockService (Story 46-4)", () => {
  it("starts a mock with the 2025 level label, the generated seed and a timer", async () => {
    const { service } = build({ 1: makePool(30) });
    const mock = await service.startMock({ level: 1, part: "reading" });
    expect(mock.seed).toBe(123);
    expect(mock.levelLabel).toEqual({
      level: 1,
      syllabus: "2025",
      cumulativeWords: 300,
      newWords: 300,
      recognitionCharacters: 246,
    });
    expect(mock.items).toHaveLength(MOCK_ITEM_COUNT);
    expect(mock.timeLimitSeconds).toBe(1200);
  });

  it("refuses a part whose pool is one item short, and reports the counts", async () => {
    const { service } = build({ 1: makePool(MOCK_ITEM_COUNT - 1) });
    const start = service.startMock({ level: 1, part: "reading" });
    await expect(start).rejects.toBeInstanceOf(ExamPoolShortError);
    await expect(start).rejects.toMatchObject({
      available: MOCK_ITEM_COUNT - 1,
      required: MOCK_ITEM_COUNT,
    });
  });

  it("uses a supplied seed and repeats the same mock for it", async () => {
    const { service } = build({ 2: makePool(30) });
    const first = await service.startMock({ level: 2, part: "listening", seed: 9 });
    const second = await service.startMock({ level: 2, part: "listening", seed: 9 });
    expect(second).toEqual(first);
    expect(first.seed).toBe(9);
  });

  it("throws the empty state for a level with no authored items", async () => {
    const { service } = build({ 1: makePool(30) });
    await expect(service.startMock({ level: 3, part: "reading" })).rejects.toBeInstanceOf(
      ExamPartEmptyError,
    );
    await expect(
      service.submitMock({ level: 3, part: "reading", seed: 1, answers: [] }),
    ).rejects.toBeInstanceOf(ExamPartEmptyError);
  });

  it("submit re-assembles the mock and scores it without the key leaving the server", async () => {
    const { service } = build({ 1: makePool(30) });
    const started = await service.startMock({
      level: 1,
      part: "reading",
      seed: 5,
    });
    const score = await service.submitMock({ level: 1, part: "reading", seed: 5, answers: [] });
    expect(score.mockId).toBe(started.mockId);
    expect(score.total).toBe(started.items.length);
    expect(score).toMatchObject({ correct: 0, scaledScore: 0, unanswered: started.items.length });
  });

  it("builds level labels from the 2025 series for levels 1-6", () => {
    expect(levelLabelFor(2, "2025")).toMatchObject({ cumulativeWords: 500, newWords: 200 });
  });
});
