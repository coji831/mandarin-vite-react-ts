/**
 * @file apps/backend/src/modules/retrieval/repositories/__tests__/WordContentRepository.test.ts
 * @description Prisma mapping and error wrapping for the retrieval word source
 * (Epic 42 / Story 42-2). Prisma is mocked; no database is touched.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

const word = vi.hoisted(() => ({
  findUnique: vi.fn(),
  findMany: vi.fn(),
}));

vi.mock("../../../../shared/infrastructure/database/client.js", () => ({
  prisma: { word },
}));

import { WordContentRepository } from "../WordContentRepository.js";

const ROW = {
  id: "w_00003",
  simplified: "的",
  pinyin: "de",
  wordHskLevels: [{ hskLevel: 1 }, { hskLevel: 3 }],
};

describe("WordContentRepository", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("maps a word row and its HSK tags to a candidate", async () => {
    word.findUnique.mockResolvedValue(ROW);

    const candidate = await new WordContentRepository().findWordById("w_00003");

    expect(word.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: "w_00003" } }),
    );
    expect(candidate).toEqual({
      contentId: "w_00003",
      simplified: "的",
      pinyin: "de",
      hskLevels: [1, 3],
    });
  });

  it("returns null when no word has the id", async () => {
    word.findUnique.mockResolvedValue(null);

    await expect(new WordContentRepository().findWordById("w_missing")).resolves.toBeNull();
  });

  it("queries glyph matches in id order", async () => {
    word.findMany.mockResolvedValue([ROW]);

    const candidates = await new WordContentRepository().findWordsByGlyph("的");

    expect(word.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { simplified: "的" }, orderBy: { id: "asc" } }),
    );
    expect(candidates).toHaveLength(1);
    expect(candidates[0].hskLevels).toEqual([1, 3]);
  });

  it("queries pinyin matches in id order", async () => {
    word.findMany.mockResolvedValue([]);

    await expect(new WordContentRepository().findWordsByPinyin("de")).resolves.toEqual([]);
    expect(word.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { pinyin: "de" }, orderBy: { id: "asc" } }),
    );
  });

  it("loads every word in id order for the fuzzy and BM25 tiers", async () => {
    word.findMany.mockResolvedValue([ROW]);

    const candidates = await new WordContentRepository().findAllWords();

    expect(word.findMany).toHaveBeenCalledWith(expect.objectContaining({ orderBy: { id: "asc" } }));
    expect(candidates).toEqual([
      { contentId: "w_00003", simplified: "的", pinyin: "de", hskLevels: [1, 3] },
    ]);
  });

  it("wraps a failed load of all words in a Failed to ... error", async () => {
    word.findMany.mockRejectedValue(new Error("connection reset"));

    await expect(new WordContentRepository().findAllWords()).rejects.toThrow(
      "Failed to find all words",
    );
  });

  it("wraps a failed id lookup in a Failed to ... error", async () => {
    word.findUnique.mockRejectedValue(new Error("connection reset"));

    await expect(new WordContentRepository().findWordById("w_00003")).rejects.toThrow(
      "Failed to find word by id",
    );
  });

  it("wraps a failed glyph lookup in a Failed to ... error", async () => {
    word.findMany.mockRejectedValue(new Error("connection reset"));

    await expect(new WordContentRepository().findWordsByGlyph("的")).rejects.toThrow(
      "Failed to find words by glyph",
    );
  });
});
