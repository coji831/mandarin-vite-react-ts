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

/** Word id per Hanzi character in the fixture passages; any other character is unmapped. */
const WORD_BY_CHAR: Record<string, string> = {
  你: "w-ni",
  好: "w-hao",
  学: "w-xue",
  吃: "w-chi",
};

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
    };
    mockSegmenterService = {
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
