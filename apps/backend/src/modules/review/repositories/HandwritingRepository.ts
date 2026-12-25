/**
 * @file apps/backend/src/modules/review/repositories/HandwritingRepository.ts
 * @description Prisma data access for the handwriting rating route (Epic 36 /
 * Story 36-2): the learner's track and the canonical id plus writing-subset
 * membership of a character or of every character of a word.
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
   * One character addressed by id or glyph, resolved to its canonical id with
   * its subset flag; `null` when the character does not exist.
   */
  async findCharacterForHandwriting(
    itemId: string,
  ): Promise<{ id: string; isHskHandwritingSubset: boolean } | null> {
    return prisma.character.findFirst({
      where: { OR: [{ id: itemId }, { glyph: itemId }] },
      select: { id: true, isHskHandwritingSubset: true },
    });
  }

  /**
   * One character addressed by id or glyph, with the glyph the typing drill
   * checks the candidate against (Epic 40 / Story 40-3); `null` when the
   * character does not exist.
   */
  async findCharacterForTyping(
    itemId: string,
  ): Promise<{ id: string; glyph: string; readings: unknown } | null> {
    return prisma.character.findFirst({
      where: { OR: [{ id: itemId }, { glyph: itemId }] },
      select: { id: true, glyph: true, readings: true },
    });
  }

  /**
   * One word addressed by id or simplified form, resolved to its canonical id
   * with the subset flag of every character; `null` when the word does not exist.
   */
  async findWordForHandwriting(
    itemId: string,
  ): Promise<{ id: string; characterFlags: boolean[] } | null> {
    const word = await prisma.word.findFirst({
      where: { OR: [{ id: itemId }, { simplified: itemId }] },
      select: {
        id: true,
        wordCharacters: {
          select: { character: { select: { isHskHandwritingSubset: true } } },
        },
      },
    });
    if (!word) return null;
    return {
      id: word.id,
      characterFlags: word.wordCharacters.map((link) => link.character.isHskHandwritingSubset),
    };
  }
}
