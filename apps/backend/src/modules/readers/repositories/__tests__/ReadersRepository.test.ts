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
  const passage = {
    findFirst: vi.fn(),
    findMany: vi.fn(),
  };
  const readingSession = {
    findMany: vi.fn(),
  };
  return { prisma: { word, passage, readingSession } };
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

describe("ReadersRepository.findCompletedPassageIds (Epic 54 / Story 54-2)", () => {
  it("returns only the caller's finished passage ids", async () => {
    const session = (passageId: string) => ({
      id: `session-${passageId}`,
      passageId,
      userId: "user-a",
      currentSentence: 0,
      completed: true,
      startedAt: new Date("2026-07-01"),
      completedAt: new Date("2026-07-02"),
      lastAccessedAt: new Date("2026-07-02"),
    });
    vi.mocked(prisma.readingSession.findMany).mockResolvedValueOnce([
      session("p-1"),
      session("p-3"),
    ]);

    const ids = await new ReadersRepository().findCompletedPassageIds("user-a");

    expect(ids).toEqual(["p-1", "p-3"]);
    expect(prisma.readingSession.findMany).toHaveBeenCalledWith({
      where: { userId: "user-a", completed: true },
      select: { passageId: true },
    });
  });
});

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

  describe("passage visibility (identity fix, Epic 39)", () => {
    interface PassageFixture {
      id: string;
      hskLevel: number;
      passageIndex: number;
      generatedById: string | null;
    }

    /** Shared (`generatedById` null), user-a's own, and user-b's generated passage. */
    const passages: PassageFixture[] = [
      { id: "p-shared", hskLevel: 1, passageIndex: 0, generatedById: null },
      { id: "p-a", hskLevel: 1, passageIndex: 1, generatedById: "user-a" },
      { id: "p-b", hskLevel: 1, passageIndex: 2, generatedById: "user-b" },
    ];

    interface WhereClause {
      id?: string;
      hskLevel?: number;
      generatedById?: string | null;
      OR?: WhereClause[];
    }

    /** Evaluates the subset of Prisma `where` the visibility predicate uses. */
    function matchesWhere(row: PassageFixture, where: WhereClause): boolean {
      if (where.OR && !where.OR.some((clause) => matchesWhere(row, clause))) return false;
      if (where.id !== undefined && row.id !== where.id) return false;
      if (where.hskLevel !== undefined && row.hskLevel !== where.hskLevel) return false;
      if ("generatedById" in where && row.generatedById !== where.generatedById) return false;
      return true;
    }

    beforeEach(() => {
      vi.mocked(prisma.passage.findFirst).mockImplementation(
        (async ({ where }: { where: WhereClause }) =>
          passages.find((row) => matchesWhere(row, where)) ?? null) as never,
      );
      vi.mocked(prisma.passage.findMany).mockImplementation((async ({
        where,
      }: {
        where: WhereClause;
      }) => passages.filter((row) => matchesWhere(row, where))) as never);
    });

    it("guest: findPassages lists shared passages only, never another user's generated one", async () => {
      const listed = await repository.findPassages();

      expect(listed.map((p) => p.id)).toEqual(["p-shared"]);
      expect(prisma.passage.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { generatedById: null } }),
      );
    });

    it("signed-in user: findPassages lists shared and the caller's own, not another user's", async () => {
      const listed = await repository.findPassages(undefined, "user-a");

      expect(listed.map((p) => p.id)).toEqual(["p-shared", "p-a"]);
    });

    it("findPassages keeps the hskLevel filter alongside the visibility predicate", async () => {
      const listed = await repository.findPassages(2, "user-a");

      expect(listed).toEqual([]);
      expect(prisma.passage.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            hskLevel: 2,
            OR: [{ generatedById: null }, { generatedById: "user-a" }],
          },
        }),
      );
    });

    it("guest: findPassageById returns a shared passage and null for a user-generated one", async () => {
      await expect(repository.findPassageById("p-shared")).resolves.toMatchObject({
        id: "p-shared",
      });
      await expect(repository.findPassageById("p-a")).resolves.toBeNull();
    });

    it("user-a: findPassageById returns own and shared, and null for user-b's passage", async () => {
      await expect(repository.findPassageById("p-a", "user-a")).resolves.toMatchObject({
        id: "p-a",
      });
      await expect(repository.findPassageById("p-shared", "user-a")).resolves.toMatchObject({
        id: "p-shared",
      });
      await expect(repository.findPassageById("p-b", "user-a")).resolves.toBeNull();
    });

    it("a hidden passage and a missing one are indistinguishable (both null)", async () => {
      const hidden = await repository.findPassageById("p-b", "user-a");
      const missing = await repository.findPassageById("no-such-passage", "user-a");

      expect(hidden).toBeNull();
      expect(missing).toBeNull();
    });
  });
});
