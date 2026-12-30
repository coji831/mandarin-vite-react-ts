/**
 * @file apps/backend/src/modules/readers/services/__tests__/ReadersService.listPassages.test.ts
 * @description Unit tests for `ReadersService.listPassages` (Epic 54 / Story 54-2): a guest
 * reads no share, a new account reads 0%, a learner reads the studied-word share of Hanzi
 * tokens (studied words only, no HSK fallback), `completed` follows the finished sessions,
 * and generated passages never appear. Also covers the pure `knownShareOf` rule.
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
import { knownShareOf } from "../recommendations.js";

/** Word id per Hanzi character in the fixtures; any other Hanzi maps to no word. */
const WORD_BY_CHAR: Record<string, string> = {
  你: "w-ni",
  好: "w-hao",
  学: "w-xue",
};

const GLYPH_BY_WORD: Record<string, string> = Object.fromEntries(
  Object.entries(WORD_BY_CHAR).map(([glyph, wordId]) => [wordId, glyph]),
);

const segmentByCharacter = (text: string): WordSegment[] =>
  [...text].map((character, index) => ({
    text: character,
    wordId: WORD_BY_CHAR[character] ?? null,
    start: index,
    end: index + 1,
  }));

const passageWith = (
  id: string,
  text: string,
  generatedById: string | null = null,
): PassageRecord => ({
  id,
  hskLevel: 1,
  passageIndex: 0,
  title: id,
  content: { sentences: [{ index: 0, text }] },
  wordCount: text.length,
  knownWordRatio: 0,
  targetHskLevel: 1,
  generatedById,
  generatedAt: new Date("2026-07-01"),
  accessCount: 0,
  lastAccessedAt: null,
  createdAt: new Date("2026-07-01"),
  updatedAt: new Date("2026-07-01"),
});

const wordRow = (itemId: string) => ({
  itemType: "word",
  itemId,
  skillDimension: "digital_recognition",
  studyCount: 1,
  stabilityDays: 0,
  productionSuccessCount: 0,
  productionSessionCount: 0,
});

describe("ReadersService.listPassages (Epic 54 / Story 54-2)", () => {
  let service: ReadersService;
  let mockRepository: any;
  let mockSegmenterService: any;
  let mockCacheService: any;

  const curatedNiHao = passageWith("p-nihao", "你好吗");
  const curatedXue = passageWith("p-xue", "学");
  const generated = passageWith("p-gen", "你", "user-a");

  beforeEach(() => {
    mockRepository = {
      findPassages: vi.fn(async () => [curatedNiHao, curatedXue, generated]),
      findStudiedWordRows: vi.fn(async () => []),
      findCompletedPassageIds: vi.fn(async () => []),
      findWordGlyphs: vi.fn(async (wordIds: string[]) =>
        wordIds.map((id) => GLYPH_BY_WORD[id]).filter((glyph): glyph is string => Boolean(glyph)),
      ),
    };
    mockSegmenterService = {
      init: vi.fn(async () => {}),
      segment: vi.fn((text: string) => segmentByCharacter(text)),
      getHskProfile: vi.fn(),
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

  it("a guest gets knownShare null and completed false, and never a generated passage", async () => {
    const listed = await service.listPassages(1);

    expect(listed.map((p) => p.id)).toEqual(["p-nihao", "p-xue"]);
    expect(listed.every((p) => p.knownShare === null && p.completed === false)).toBe(true);
    expect(mockRepository.findStudiedWordRows).not.toHaveBeenCalled();
    expect(mockRepository.findCompletedPassageIds).not.toHaveBeenCalled();
  });

  it("a new account with no studied word reads 0 for every text and reads no passage", async () => {
    const listed = await service.listPassages(undefined, "user-new");

    expect(listed.map((p) => p.knownShare)).toEqual([0, 0]);
    expect(mockSegmenterService.segment).not.toHaveBeenCalled();
  });

  it("a learner with studied words gets the share of Hanzi tokens in the studied set", async () => {
    mockRepository.findStudiedWordRows.mockResolvedValue([wordRow("w-ni")]);

    const listed = await service.listPassages(undefined, "user-a");

    // 你好吗: three Hanzi tokens, only 你 is studied, so 1/3.
    const nihao = listed.find((p) => p.id === "p-nihao");
    expect(nihao?.knownShare).toBeCloseTo(1 / 3);
    // 学: its one token is not studied.
    expect(listed.find((p) => p.id === "p-xue")?.knownShare).toBe(0);
  });

  it("counts studied words only: a studied word outside the text does not raise the share", async () => {
    mockRepository.findStudiedWordRows.mockResolvedValue([wordRow("w-xue")]);

    const listed = await service.listPassages(undefined, "user-a");

    expect(listed.find((p) => p.id === "p-nihao")?.knownShare).toBe(0);
    expect(listed.find((p) => p.id === "p-xue")?.knownShare).toBe(1);
  });

  it("completed follows the caller's finished texts, per learner", async () => {
    mockRepository.findStudiedWordRows.mockResolvedValue([wordRow("w-ni")]);
    mockRepository.findCompletedPassageIds.mockResolvedValue(["p-xue"]);

    const listed = await service.listPassages(undefined, "user-a");

    expect(listed.find((p) => p.id === "p-xue")?.completed).toBe(true);
    expect(listed.find((p) => p.id === "p-nihao")?.completed).toBe(false);
    expect(mockRepository.findCompletedPassageIds).toHaveBeenCalledWith("user-a");
  });

  it("a new account still sees completed from its finished texts", async () => {
    mockRepository.findCompletedPassageIds.mockResolvedValue(["p-nihao"]);

    const listed = await service.listPassages(undefined, "user-new");

    expect(listed.find((p) => p.id === "p-nihao")).toMatchObject({
      knownShare: 0,
      completed: true,
    });
  });
});

describe("knownShareOf (Epic 54 / Story 54-2)", () => {
  const studied = new Set(["word:w-ni"]);

  it("is the share of Hanzi tokens whose word is studied", () => {
    expect(knownShareOf(["w-ni", null, "w-hao", "w-ni"], studied)).toBe(0.5);
  });

  it("reads 0 for a passage with no Hanzi token", () => {
    expect(knownShareOf([], studied)).toBe(0);
  });

  it("reads 0 when nothing is studied", () => {
    expect(knownShareOf(["w-ni", "w-hao"], new Set())).toBe(0);
  });
});
