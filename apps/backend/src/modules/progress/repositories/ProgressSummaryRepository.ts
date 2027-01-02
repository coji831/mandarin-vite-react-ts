/**
 * @file apps/backend/src/modules/progress/repositories/ProgressSummaryRepository.ts
 * @description Read-only Prisma queries for the Progress summary (Epic 53 / Story 53-2): a level's word and writing-list
 *   sets, the learner's correct recognition and handwriting answers over them, and the words they heard and said
 *   (Epic 56 / Story 56-3). A read only.
 */
import { SKILL_DIMENSIONS } from "@mandarin/shared-constants";
import { prisma } from "../../../shared/infrastructure/database/client.js";

export class ProgressSummaryRepository {
  /** The word ids of a level, each once even when a word is tagged at several levels. */
  async wordIds(level: number): Promise<string[]> {
    const rows = await prisma.wordHskLevel.findMany({
      where: { hskLevel: level },
      select: { wordId: true },
      distinct: ["wordId"],
    });
    return rows.map((row) => row.wordId);
  }

  /** The handwriting writing-list character ids of a level. */
  async writingListCharacterIds(level: number): Promise<string[]> {
    const rows = await prisma.characterHskLevel.findMany({
      where: { hskLevel: level, character: { isHskHandwritingSubset: true } },
      select: { characterId: true },
    });
    return rows.map((row) => row.characterId);
  }

  /** How many of the given words the learner has answered correctly at least once on recognition. */
  async countReadWords(userId: string, wordIds: readonly string[]): Promise<number> {
    if (wordIds.length === 0) return 0;
    const rows = await prisma.srsCardState.findMany({
      where: {
        userId,
        itemType: "word",
        skillDimension: SKILL_DIMENSIONS.DIGITAL_RECOGNITION,
        itemId: { in: [...wordIds] },
        correctCount: { gt: 0 },
      },
      select: { itemId: true },
      distinct: ["itemId"],
    });
    return rows.length;
  }

  /** How many of the given words the learner has heard, and how many said. One record per learner and word. */
  async countSpokenWords(
    userId: string,
    wordIds: readonly string[],
  ): Promise<{ hear: number; say: number }> {
    if (wordIds.length === 0) return { hear: 0, say: 0 };
    const inSet = { userId, wordId: { in: [...wordIds] } };
    const [hear, say] = await Promise.all([
      prisma.speakingWordRecord.count({ where: { ...inSet, heardAt: { not: null } } }),
      prisma.speakingWordRecord.count({ where: { ...inSet, saidAt: { not: null } } }),
    ]);
    return { hear, say };
  }

  /** How many of the given characters the learner has answered correctly at least once on handwriting. */
  async countWrittenCharacters(userId: string, characterIds: readonly string[]): Promise<number> {
    if (characterIds.length === 0) return 0;
    const rows = await prisma.srsCardState.findMany({
      where: {
        userId,
        itemType: "character",
        skillDimension: SKILL_DIMENSIONS.HANDWRITING,
        itemId: { in: [...characterIds] },
        correctCount: { gt: 0 },
      },
      select: { itemId: true },
      distinct: ["itemId"],
    });
    return rows.length;
  }
}
