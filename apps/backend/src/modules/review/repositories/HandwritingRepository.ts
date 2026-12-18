/**
 * @file apps/backend/src/modules/review/repositories/HandwritingRepository.ts
 * @description Prisma data access for the handwriting rating route (Epic 36 /
 * Story 36-2): the learner's track and the writing-subset membership of a
 * character or of every character of a word.
 */
import { prisma } from "../../../shared/infrastructure/database/client.js";

export class HandwritingRepository {
  /** The learner's chosen track, or `null` when none was chosen. */
  async findTrack(userId: string): Promise<string | null> {
    const gate = await prisma.phaseGate.findUnique({
      where: { userId },
      select: { track: true },
    });
    return gate?.track ?? null;
  }

  /**
   * Subset flag for one character addressed by id or glyph; `null` when the
   * character does not exist.
   */
  async findCharacterSubsetFlag(itemId: string): Promise<boolean | null> {
    const character = await prisma.character.findFirst({
      where: { OR: [{ id: itemId }, { glyph: itemId }] },
      select: { isHskHandwritingSubset: true },
    });
    return character ? character.isHskHandwritingSubset : null;
  }

  /**
   * Subset flags for every character of a word addressed by id or simplified
   * form; `null` when the word does not exist.
   */
  async findWordCharacterSubsetFlags(itemId: string): Promise<boolean[] | null> {
    const word = await prisma.word.findFirst({
      where: { OR: [{ id: itemId }, { simplified: itemId }] },
      select: {
        wordCharacters: {
          select: { character: { select: { isHskHandwritingSubset: true } } },
        },
      },
    });
    if (!word) return null;
    return word.wordCharacters.map((link) => link.character.isHskHandwritingSubset);
  }
}
