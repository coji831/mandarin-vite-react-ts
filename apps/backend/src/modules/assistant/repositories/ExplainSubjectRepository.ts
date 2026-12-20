/**
 * @file apps/backend/src/modules/assistant/repositories/ExplainSubjectRepository.ts
 * @description Prisma-backed `ExplainSubjectSource` (Epic 42 / Story 42-5). Reads the shared
 *   `Word` and `GrammarPattern` rows the explain chain needs for the `db` step and prompt input.
 */

import { prisma } from "../../../shared/infrastructure/database/client.js";
import type { ExplainSubject, ExplainSubjectSource } from "../types/explain.js";

function joinParts(parts: Array<string | null | undefined>): string {
  return parts
    .filter((part): part is string => typeof part === "string" && part.length > 0)
    .join(" | ");
}

export class ExplainSubjectRepository implements ExplainSubjectSource {
  async findSubject(contentId: string, kind: string): Promise<ExplainSubject | null> {
    try {
      if (kind === "word") {
        const row = await prisma.word.findUnique({
          where: { id: contentId },
          select: { simplified: true, pinyin: true, meaning: true },
        });
        if (row === null) return null;
        return {
          subjectText: joinParts([row.simplified, row.pinyin, row.meaning]),
          referenceExplanation: null,
        };
      }
      if (kind === "grammar") {
        const row = await prisma.grammarPattern.findUnique({
          where: { content_id: contentId },
          select: { name: true, structure: true, explanation: true },
        });
        if (row === null) return null;
        return {
          subjectText: joinParts([row.name, row.structure]),
          referenceExplanation: row.explanation,
        };
      }
      return null;
    } catch (error) {
      throw new Error("Failed to find explain subject", { cause: error });
    }
  }
}
