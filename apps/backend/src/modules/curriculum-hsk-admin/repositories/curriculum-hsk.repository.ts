/**
 * @file apps/backend/src/modules/curriculum-hsk-admin/repositories/curriculum-hsk.repository.ts
 * @description Epic 48 / Story 48-2 (curriculum edit): Prisma access for the HSK-level edit. Each
 *   method writes the entity, its HSK-level row and one `AuditLog` row in ONE transaction, so a
 *   failed audit insert rolls the curriculum change back with it.
 */

import { prisma } from "../../../shared/infrastructure/database/client.js";
import type { AuditRecord } from "../../audit/index.js";
import {
  CurriculumItemNotFoundError,
  CurriculumMultiTagConflictError,
  WORD_HSK_VERSION_DEFAULT,
  type CharacterHskLevelRow,
  type WordHskLevelRow,
} from "../types/curriculum-hsk.js";

/** The prior state read inside the transaction, handed to the audit builder. */
export interface WordHskPrior {
  previousHskLevel: number | null;
}

export interface CharacterHskPrior {
  previousHskLevel: number | null;
}

export class CurriculumHskRepository {
  /**
   * Sets `Word.hskLevel` and replaces the word's single `WordHskLevel` row with one row at the new
   * level. A word with several tags is refused (409) rather than silently losing its other levels.
   */
  async applyWordHskLevel(
    wordId: string,
    hskLevel: number,
    buildAudit: (prior: WordHskPrior) => AuditRecord,
  ): Promise<WordHskLevelRow> {
    return prisma.$transaction(async (tx) => {
      const word = await tx.word.findUnique({ where: { id: wordId }, select: { hskLevel: true } });
      if (!word) {
        throw new CurriculumItemNotFoundError("word");
      }
      const tags = await tx.wordHskLevel.findMany({
        where: { wordId },
        select: { hskVersion: true },
      });
      if (tags.length > 1) {
        throw new CurriculumMultiTagConflictError(wordId);
      }

      const audit = buildAudit({ previousHskLevel: word.hskLevel });

      await tx.word.update({ where: { id: wordId }, data: { hskLevel } });
      await tx.wordHskLevel.deleteMany({ where: { wordId } });
      await tx.wordHskLevel.create({
        data: {
          wordId,
          hskLevel,
          hskVersion: tags[0]?.hskVersion ?? WORD_HSK_VERSION_DEFAULT,
        },
      });

      await tx.auditLog.create({
        data: {
          actorUserId: audit.actorUserId,
          action: audit.action,
          targetType: audit.targetType,
          targetId: audit.targetId,
          details: audit.details ?? undefined,
          occurredAt: audit.occurredAt,
        },
      });

      return { wordId, hskLevel };
    });
  }

  /** Sets `Character.hskLevel` and upserts its single `CharacterHskLevel` row, with one audit row. */
  async applyCharacterHskLevel(
    characterId: string,
    hskLevel: number,
    buildAudit: (prior: CharacterHskPrior) => AuditRecord,
  ): Promise<CharacterHskLevelRow> {
    return prisma.$transaction(async (tx) => {
      const character = await tx.character.findUnique({
        where: { id: characterId },
        select: { hskLevel: true },
      });
      if (!character) {
        throw new CurriculumItemNotFoundError("character");
      }

      const audit = buildAudit({ previousHskLevel: character.hskLevel });

      await tx.character.update({ where: { id: characterId }, data: { hskLevel } });
      await tx.characterHskLevel.upsert({
        where: { characterId },
        create: { characterId, hskLevel },
        update: { hskLevel },
      });

      await tx.auditLog.create({
        data: {
          actorUserId: audit.actorUserId,
          action: audit.action,
          targetType: audit.targetType,
          targetId: audit.targetId,
          details: audit.details ?? undefined,
          occurredAt: audit.occurredAt,
        },
      });

      return { characterId, hskLevel };
    });
  }
}
