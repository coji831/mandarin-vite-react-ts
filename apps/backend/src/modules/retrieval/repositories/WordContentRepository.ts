/**
 * @file apps/backend/src/modules/retrieval/repositories/WordContentRepository.ts
 * @description Prisma-backed `RetrievalContentSource` for the exact tiers (Epic 42 /
 * Story 42-2). Reads `Word` and its `WordHskLevel` tags. Services never touch Prisma
 * directly; the retriever depends on the interface only.
 */
import { prisma } from "../../../shared/infrastructure/database/client.js";
import type { RetrievalContentSource, RetrievalWordCandidate } from "../types/index.js";

/** Columns the retriever needs, and nothing more. */
const WORD_CANDIDATE_SELECT = {
  id: true,
  simplified: true,
  pinyin: true,
  wordHskLevels: { select: { hskLevel: true } },
} as const;

/** Row shape returned by `WORD_CANDIDATE_SELECT`. */
interface WordCandidateRow {
  id: string;
  simplified: string | null;
  pinyin: string | null;
  wordHskLevels: Array<{ hskLevel: number }>;
}

function toCandidate(row: WordCandidateRow): RetrievalWordCandidate {
  return {
    contentId: row.id,
    simplified: row.simplified,
    pinyin: row.pinyin,
    hskLevels: row.wordHskLevels.map((level) => level.hskLevel),
  };
}

export class WordContentRepository implements RetrievalContentSource {
  async findWordById(id: string): Promise<RetrievalWordCandidate | null> {
    try {
      const row = await prisma.word.findUnique({
        where: { id },
        select: WORD_CANDIDATE_SELECT,
      });
      return row === null ? null : toCandidate(row);
    } catch (error) {
      throw new Error("Failed to find word by id", { cause: error });
    }
  }

  async findWordsByGlyph(glyph: string): Promise<RetrievalWordCandidate[]> {
    try {
      const rows = await prisma.word.findMany({
        where: { simplified: glyph },
        orderBy: { id: "asc" },
        select: WORD_CANDIDATE_SELECT,
      });
      return rows.map(toCandidate);
    } catch (error) {
      throw new Error("Failed to find words by glyph", { cause: error });
    }
  }

  async findWordsByPinyin(pinyin: string): Promise<RetrievalWordCandidate[]> {
    try {
      const rows = await prisma.word.findMany({
        where: { pinyin },
        orderBy: { id: "asc" },
        select: WORD_CANDIDATE_SELECT,
      });
      return rows.map(toCandidate);
    } catch (error) {
      throw new Error("Failed to find words by pinyin", { cause: error });
    }
  }

  async findAllWords(): Promise<RetrievalWordCandidate[]> {
    try {
      const rows = await prisma.word.findMany({
        orderBy: { id: "asc" },
        select: WORD_CANDIDATE_SELECT,
      });
      return rows.map(toCandidate);
    } catch (error) {
      throw new Error("Failed to find all words", { cause: error });
    }
  }
}
