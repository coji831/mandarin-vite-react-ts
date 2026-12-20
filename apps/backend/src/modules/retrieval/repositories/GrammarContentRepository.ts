/**
 * @file apps/backend/src/modules/retrieval/repositories/GrammarContentRepository.ts
 * @description Prisma-backed `RetrievalGrammarContentSource` for the grammar kind (Epic 42).
 * Reads `GrammarPattern` rows by their `content_id` business key. Services never touch Prisma
 * directly; the retriever depends on the interface only.
 */
import { prisma } from "../../../shared/infrastructure/database/client.js";
import type { RetrievalGrammarCandidate, RetrievalGrammarContentSource } from "../types/index.js";

/** Columns the retriever needs, and nothing more. */
const GRAMMAR_CANDIDATE_SELECT = {
  content_id: true,
  name: true,
  structure: true,
  phase: true,
} as const;

/** Row shape returned by `GRAMMAR_CANDIDATE_SELECT`. */
interface GrammarCandidateRow {
  content_id: string;
  name: string;
  structure: string;
  phase: number;
}

function toCandidate(row: GrammarCandidateRow): RetrievalGrammarCandidate {
  return {
    contentId: row.content_id,
    name: row.name,
    structure: row.structure,
    phase: row.phase,
  };
}

export class GrammarContentRepository implements RetrievalGrammarContentSource {
  async findPatternById(contentId: string): Promise<RetrievalGrammarCandidate | null> {
    try {
      const row = await prisma.grammarPattern.findUnique({
        where: { content_id: contentId },
        select: GRAMMAR_CANDIDATE_SELECT,
      });
      return row === null ? null : toCandidate(row);
    } catch (error) {
      throw new Error("Failed to find grammar pattern by id", { cause: error });
    }
  }

  async findAllPatterns(): Promise<RetrievalGrammarCandidate[]> {
    try {
      const rows = await prisma.grammarPattern.findMany({
        orderBy: { content_id: "asc" },
        select: GRAMMAR_CANDIDATE_SELECT,
      });
      return rows.map(toCandidate);
    } catch (error) {
      throw new Error("Failed to find all grammar patterns", { cause: error });
    }
  }
}
