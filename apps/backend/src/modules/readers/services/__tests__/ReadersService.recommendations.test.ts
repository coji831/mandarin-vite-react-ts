/**
 * @file apps/backend/src/modules/readers/services/__tests__/ReadersService.recommendations.test.ts
 * @description Unit tests for `ReadersService.recommendPassages` (Epic 39 / Story
 * 39-6): the shared studied set drives the ranking, a caller with no studied word
 * reads no passage, per-user isolation holds, and the reason string is stated.
 */
import { describe, it, expect, beforeEach, vi } from "vitest";

vi.mock("../../../../shared/utils/logger", () => ({
  createLogger: vi.fn(() => ({
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  })),
}));

import { ReadersService } from "../ReadersService.js";
import type { PassageRecord, WordSegment } from "../../types/readers.js";
import { RECOMMENDATION_SEGMENT_CONCURRENCY } from "../recommendations.js";

/** Word id per Hanzi character in the fixture passages; any other character is unmapped. */
const WORD_BY_CHAR: Record<string, string> = {
  你: "w-ni",
  好: "w-hao",
  学: "w-xue",
  吃: "w-chi",
};

/** The simplified glyph of each fixture word id (the repository's `findWordGlyphs`). */
const GLYPH_BY_WORD: Record<string, string> = Object.fromEntries(
  Object.entries(WORD_BY_CHAR).map(([glyph, wordId]) => [wordId, glyph]),
);

/** One segment per character: Hanzi maps to its word id, other characters are unmapped. */
const segmentByCharacter = (text: string): WordSegment[] =>
  [...text].map((character, index) => ({
    text: character,
    wordId: WORD_BY_CHAR[character] ?? null,
    start: index,
    end: index + 1,
  }));

const passageWithText = (id: string, text: string): PassageRecord => ({
  id,
  hskLevel: 1,
  passageIndex: 0,
  title: id,
  content: { sentences: [{ index: 0, text }] },
  wordCount: text.length,
  knownWordRatio: 0,
  targetHskLevel: 1,
  generatedById: null,
  generatedAt: new Date("2026-07-01"),
  accessCount: 0,
  lastAccessedAt: null,
  createdAt: new Date("2026-07-01"),
  updatedAt: new Date("2026-07-01"),
});

/** A word SRS row as the repository returns it. */
const wordRow = (itemId: string, studyCount = 1) => ({
  itemType: "word",
  itemId,
  skillDimension: "digital_recognition",
  studyCount,
  stabilityDays: 0,
  productionSuccessCount: 0,
  productionSessionCount: 0,
});

describe("ReadersService.recommendPassages (Epic 39 / Story 39-6)", () => {
  let service: ReadersService;
  let mockRepository: any;
  let mockSegmenterService: any;
  let mockCacheService: any;

  beforeEach(() => {
    mockRepository = {
      findStudiedWordRows: vi.fn(async () => []),
      findPassages: vi.fn(async () => []),
      findWordGlyphs: vi.fn(async (wordIds: string[]) =>
        wordIds.map((id) => GLYPH_BY_WORD[id]).filter((glyph): glyph is string => Boolean(glyph)),
      ),
    };
    mockSegmenterService = {
      init: vi.fn(async () => {}),
      segment: vi.fn((text: string) => segmentByCharacter(text)),
      getHskProfile: vi.fn(async () => ({
        distribution: {},
        unknownRatio: 0,
        knownWordRatio: 0,
        totalWords: 0,
      })),
      enrichSentences: vi.fn(),
      getWordHskLevel: vi.fn(),
    };
    mockCacheService = {
      get: vi.fn(async () => null),
      set: vi.fn(async () => undefined),
    };

    service = new ReadersService(
      mockRepository,
      {} as any,
      mockSegmenterService,
      mockCacheService,
      {} as any,
      {} as any,
      { getTrack: vi.fn(async () => null) },
      { isPivotReached: vi.fn(async () => false) },
      { enqueueWordItem: vi.fn(async () => undefined) },
    );
  });

  it("returns an empty list and reads no passage when the caller has no studied word", async () => {
    mockRepository.findStudiedWordRows.mockResolvedValue([]);

    await expect(service.recommendPassages("user-a")).resolves.toEqual([]);
    expect(mockRepository.findPassages).not.toHaveBeenCalled();
  });

  it("treats a word row with studyCount 0 as not studied (the shared getStudiedSet rule)", async () => {
    mockRepository.findStudiedWordRows.mockResolvedValue([wordRow("w-ni", 0)]);
    mockRepository.findPassages.mockResolvedValue([passageWithText("p1", "你好")]);

    await expect(service.recommendPassages("user-a")).resolves.toEqual([]);
    expect(mockRepository.findPassages).not.toHaveBeenCalled();
  });

  it("reads the studied set for the caller only", async () => {
    mockRepository.findStudiedWordRows.mockResolvedValue([]);

    await service.recommendPassages("user-a");

    expect(mockRepository.findStudiedWordRows).toHaveBeenCalledWith("user-a");
  });

  it("recommends the passages that overlap the studied words, with the stated reason", async () => {
    mockRepository.findStudiedWordRows.mockResolvedValue([wordRow("w-ni"), wordRow("w-hao")]);
    mockRepository.findPassages.mockResolvedValue([
      passageWithText("p-none", "学习"),
      passageWithText("p-full", "你好"),
      passageWithText("p-half", "你学"),
    ]);

    const result = await service.recommendPassages("user-a");

    expect(result).toEqual([
      { passageId: "p-full", reason: "Uses 2 words you have studied" },
      { passageId: "p-half", reason: "Uses 1 words you have studied" },
    ]);
  });

  it("caps the result at three recommendations", async () => {
    mockRepository.findStudiedWordRows.mockResolvedValue([wordRow("w-ni")]);
    mockRepository.findPassages.mockResolvedValue(
      ["p1", "p2", "p3", "p4"].map((id) => passageWithText(id, "你好")),
    );

    const result = await service.recommendPassages("user-a");

    expect(result).toHaveLength(3);
  });

  it("does not leak one learner's studied words into another learner's recommendations", async () => {
    mockRepository.findStudiedWordRows.mockImplementation(async (userId: string) =>
      userId === "user-a" ? [wordRow("w-ni")] : [wordRow("w-chi")],
    );
    mockRepository.findPassages.mockResolvedValue([
      passageWithText("p-ni", "你好"),
      passageWithText("p-chi", "吃"),
    ]);

    const forA = await service.recommendPassages("user-a");
    const forB = await service.recommendPassages("user-b");

    expect(forA.map((r) => r.passageId)).toEqual(["p-ni"]);
    expect(forB.map((r) => r.passageId)).toEqual(["p-chi"]);
  });

  it("candidates are shared or own: the caller's own are excluded as in the list, and another user's generated passage is never a candidate", async () => {
    mockRepository.findStudiedWordRows.mockResolvedValue([wordRow("w-ni")]);
    const everyPassage = [
      { ...passageWithText("p-own", "你好"), generatedById: "user-a" },
      { ...passageWithText("p-other", "你好"), generatedById: "user-b" },
      passageWithText("p-shared", "你好"),
    ];
    // The repository applies the shared-or-own predicate in its query (ReadersRepository.findPassages).
    mockRepository.findPassages.mockImplementation(async (_hskLevel?: number, userId?: string) =>
      everyPassage.filter((p) => p.generatedById === null || p.generatedById === userId),
    );

    await expect(service.recommendPassages("user-a")).resolves.toEqual([
      { passageId: "p-shared", reason: "Uses 1 words you have studied" },
    ]);
    expect(mockRepository.findPassages).toHaveBeenCalledWith(undefined, "user-a");
    // user-b never sees user-a's generated passage, and their own is excluded as in the list.
    await expect(service.recommendPassages("user-b")).resolves.toEqual([
      { passageId: "p-shared", reason: "Uses 1 words you have studied" },
    ]);
    expect(mockRepository.findPassages).toHaveBeenCalledWith(undefined, "user-b");
  });

  it("segments only the passages that can contain a studied word (cold cache)", async () => {
    mockRepository.findStudiedWordRows.mockResolvedValue([wordRow("w-ni")]);
    mockRepository.findPassages.mockResolvedValue([
      passageWithText("p-none", "学习吃饭"),
      passageWithText("p-hit", "你学"),
    ]);

    await service.recommendPassages("user-a");

    expect(mockSegmenterService.segment).toHaveBeenCalledWith("你学");
    expect(mockSegmenterService.segment).not.toHaveBeenCalledWith("学习吃饭");
    expect(mockRepository.findWordGlyphs).toHaveBeenCalledWith(["w-ni"]);
  });

  it("bounds the cold-cache segmentation work to the concurrency limit, and still scores every candidate", async () => {
    mockRepository.findStudiedWordRows.mockResolvedValue([wordRow("w-ni")]);
    const candidateCount = 12;
    mockRepository.findPassages.mockResolvedValue(
      Array.from({ length: candidateCount }, (_, index) => passageWithText(`p${index}`, "你好")),
    );

    let inFlight = 0;
    let maxInFlight = 0;
    mockSegmenterService.getHskProfile = vi.fn(async () => {
      inFlight += 1;
      maxInFlight = Math.max(maxInFlight, inFlight);
      await new Promise((resolve) => setTimeout(resolve, 2));
      inFlight -= 1;
      return { distribution: {}, unknownRatio: 0, knownWordRatio: 0, totalWords: 0 };
    });

    const result = await service.recommendPassages("user-a");

    expect(maxInFlight).toBeLessThanOrEqual(RECOMMENDATION_SEGMENT_CONCURRENCY);
    expect(maxInFlight).toBeGreaterThan(1);
    expect(mockSegmenterService.getHskProfile).toHaveBeenCalledTimes(candidateCount);
    expect(result).toHaveLength(3);
  });

  it("keeps the passage order as the tie-break for equal shares", async () => {
    mockRepository.findStudiedWordRows.mockResolvedValue([wordRow("w-ni")]);
    mockRepository.findPassages.mockResolvedValue([
      passageWithText("first", "你吃"),
      passageWithText("second", "你学"),
    ]);

    const result = await service.recommendPassages("user-a");

    expect(result.map((entry) => entry.passageId)).toEqual(["first", "second"]);
  });

  it("reuses the passage segment cache, computing segments only on a miss", async () => {
    mockRepository.findStudiedWordRows.mockResolvedValue([wordRow("w-ni")]);
    mockRepository.findPassages.mockResolvedValue([passageWithText("p1", "你好")]);

    await service.recommendPassages("user-a");

    expect(mockCacheService.get).toHaveBeenCalledWith("passage:segments:p1");
    expect(mockSegmenterService.segment).toHaveBeenCalledWith("你好");
    expect(mockCacheService.set).toHaveBeenCalledWith(
      "passage:segments:p1",
      expect.objectContaining({ segments: expect.any(Array) }),
      expect.any(Number),
    );
  });
});
