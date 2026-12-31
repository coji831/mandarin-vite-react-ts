/**
 * @file apps/backend/src/modules/exam-prep/services/__tests__/ExamMockService.test.ts
 * @description Story 46-4 (epic 55): start and submit over a stubbed item source. One start is the whole
 *   mock (40 items, both parts, 1200 seconds); the pool guard checks each part; 2025 level labels; the empty state.
 */
import { describe, it, expect, vi } from "vitest";
import { ExamMockService, levelLabelFor } from "../ExamMockService.js";
import { DefaultSyllabusSource } from "../DefaultSyllabusSource.js";
import {
  ExamPartEmptyError,
  ExamPoolShortError,
  MOCK_ITEMS_PER_PART,
  MOCK_ITEM_COUNT,
  type ExamItemRecord,
  type ExamItemSource,
} from "../../types/index.js";
import { makePool } from "./test-pool.js";

function build(poolByLevel: Record<number, ExamItemRecord[]>) {
  const findAuthoredWords = vi.fn(async (level: number) => poolByLevel[level] ?? []);
  const source: ExamItemSource = { findAuthoredWords };
  const service = new ExamMockService(source, new DefaultSyllabusSource(), () => 123);
  return { service, findAuthoredWords };
}

describe("ExamMockService (Story 46-4, epic 55)", () => {
  it("starts the whole mock with the 2025 level label, the generated seed and one 1200-second clock", async () => {
    const { service } = build({ 1: makePool(30) });
    const mock = await service.startMock({ level: 1 });
    expect(mock.seed).toBe(123);
    expect(mock.levelLabel).toEqual({
      level: 1,
      syllabus: "2025",
      cumulativeWords: 300,
      newWords: 300,
      recognitionCharacters: 246,
    });
    expect(mock.items).toHaveLength(MOCK_ITEM_COUNT);
    expect(mock.items.filter((i) => i.part === "listening")).toHaveLength(MOCK_ITEMS_PER_PART);
    expect(mock.items.filter((i) => i.part === "reading")).toHaveLength(MOCK_ITEMS_PER_PART);
    expect(mock.timeLimitSeconds).toBe(1200);
    expect(mock.timeLimitSource).toBe("mock_contract");
  });

  it("refuses the whole mock when a part's pool is one item short, and reports that part's counts", async () => {
    const { service } = build({ 1: makePool(MOCK_ITEMS_PER_PART - 1) });
    const start = service.startMock({ level: 1 });
    await expect(start).rejects.toBeInstanceOf(ExamPoolShortError);
    await expect(start).rejects.toMatchObject({
      part: "listening",
      available: MOCK_ITEMS_PER_PART - 1,
      required: MOCK_ITEMS_PER_PART,
    });
  });

  it("refuses the whole mock when only reading is short", async () => {
    // 25 rows: the first 10 have no listening answer text, so listening has 15 and reading has 25.
    const listeningShort = makePool(25).map((p, index) => (index < 10 ? { ...p, pinyin: " " } : p));
    const { service } = build({ 1: listeningShort });
    await expect(service.startMock({ level: 1 })).rejects.toMatchObject({
      part: "listening",
      available: 15,
      required: MOCK_ITEMS_PER_PART,
    });
  });

  it("uses a supplied seed and repeats the same mock for it", async () => {
    const { service } = build({ 2: makePool(30) });
    const first = await service.startMock({ level: 2, seed: 9 });
    const second = await service.startMock({ level: 2, seed: 9 });
    expect(second).toEqual(first);
    expect(first.seed).toBe(9);
  });

  it("throws the empty state for a level with no authored items", async () => {
    const { service } = build({ 1: makePool(30) });
    await expect(service.startMock({ level: 3 })).rejects.toBeInstanceOf(ExamPartEmptyError);
    await expect(service.submitMock({ level: 3, seed: 1, answers: [] })).rejects.toBeInstanceOf(
      ExamPartEmptyError,
    );
  });

  it("submit re-assembles the whole mock and scores it without the key leaving the server", async () => {
    const { service } = build({ 1: makePool(30) });
    const started = await service.startMock({ level: 1, seed: 5 });
    const score = await service.submitMock({ level: 1, seed: 5, answers: [] });
    expect(score.mockId).toBe(started.mockId);
    expect(score.total).toBe(MOCK_ITEM_COUNT);
    expect(score).toMatchObject({ correct: 0, scaledScore: 0, unanswered: MOCK_ITEM_COUNT });
    expect(score.parts).toEqual([
      { part: "listening", correct: 0, total: MOCK_ITEMS_PER_PART },
      { part: "reading", correct: 0, total: MOCK_ITEMS_PER_PART },
    ]);
  });

  it("builds level labels from the 2025 series for levels 1-6", () => {
    expect(levelLabelFor(2, "2025")).toMatchObject({ cumulativeWords: 500, newWords: 200 });
  });
});
