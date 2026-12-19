/**
 * @file apps/backend/src/modules/readers/repositories/__tests__/ReadersRepository.test.ts
 * @description Repository tests for the reader word reads (Epic 39 / Stories 39-3, 39-6).
 * `Word.simplified` is not unique: two rows can share a glyph. `findWordByGlyph` must pick
 * the same row on every call (the lowest `Word.id`), and the word-glyph batch read returns
 * nothing without touching Prisma when given no ids.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../../../../shared/infrastructure/database/client.js", () => {
  const word = {
    findFirst: vi.fn(),
    findUnique: vi.fn(),
    findMany: vi.fn(),
  };
  return { prisma: { word } };
});

import { prisma } from "../../../../shared/infrastructure/database/client.js";
import { ReadersRepository } from "../ReadersRepository.js";

interface WordFixture {
  id: string;
  simplified: string | null;
  pinyin: string | null;
  meaning: string | null;
}

/** Two dictionary rows that share the glyph 行, inserted out of id order. */
const rowsSharingGlyph: WordFixture[] = [
  { id: "w_00009", simplified: "行", pinyin: "háng", meaning: "row" },
  { id: "w_00003", simplified: "行", pinyin: "xíng", meaning: "to walk" },
];

/** A `findFirst` that applies `where` and `orderBy` the way Prisma does over this fixture. */
function findFirstOver(rows: WordFixture[]) {
  return async ({
    where,
    orderBy,
  }: {
    where: { simplified?: string };
    orderBy?: { id?: "asc" | "desc" };
  }) => {
    const matched = rows.filter((row) => row.simplified === where.simplified);
    if (orderBy?.id) {
      matched.sort((a, b) =>
        orderBy.id === "asc" ? a.id.localeCompare(b.id) : b.id.localeCompare(a.id),
      );
    }
    return matched[0] ?? null;
  };
}

describe("ReadersRepository word reads (Epic 39 / Stories 39-3, 39-6)", () => {
  let repository: ReadersRepository;

  beforeEach(() => {
    vi.clearAllMocks();
    repository = new ReadersRepository();
  });

  describe("findWordByGlyph", () => {
    it("queries with an explicit id tiebreak so the choice never depends on row order", async () => {
      vi.mocked(prisma.word.findFirst).mockImplementation(findFirstOver(rowsSharingGlyph) as never);

      await repository.findWordByGlyph("行");

      expect(prisma.word.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({ where: { simplified: "行" }, orderBy: { id: "asc" } }),
      );
    });

    it("returns the same lowest-id word on every call when two rows share a glyph", async () => {
      vi.mocked(prisma.word.findFirst).mockImplementation(findFirstOver(rowsSharingGlyph) as never);

      const first = await repository.findWordByGlyph("行");
      const second = await repository.findWordByGlyph("行");
      const third = await repository.findWordByGlyph("行");

      expect(first?.id).toBe("w_00003");
      expect(second?.id).toBe("w_00003");
      expect(third?.id).toBe("w_00003");
    });

    it("returns null when no word has the glyph", async () => {
      vi.mocked(prisma.word.findFirst).mockImplementation(findFirstOver(rowsSharingGlyph) as never);

      await expect(repository.findWordByGlyph("龘")).resolves.toBeNull();
    });
  });

  describe("findWordGlyphs", () => {
    it("returns no glyphs and makes no Prisma call for an empty id list", async () => {
      await expect(repository.findWordGlyphs([])).resolves.toEqual([]);
      expect(prisma.word.findMany).not.toHaveBeenCalled();
    });

    it("returns the simplified glyph of each word that has one", async () => {
      vi.mocked(prisma.word.findMany).mockResolvedValue([
        { simplified: "你" },
        { simplified: "好" },
      ] as never);

      await expect(repository.findWordGlyphs(["w_1", "w_2"])).resolves.toEqual(["你", "好"]);
      expect(prisma.word.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: { in: ["w_1", "w_2"] }, simplified: { not: null } },
        }),
      );
    });
  });
});
