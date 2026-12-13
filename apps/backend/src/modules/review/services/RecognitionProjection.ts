/**
 * @file apps/backend/src/modules/review/services/RecognitionProjection.ts
 * @description The ONE writer of `CharacterProgress` (Epic 27 / Story 27-4).
 *
 * `CharacterProgress` is a projection, not a fourth state layer: every field is
 * derived from the learner's `digital_recognition` SRS rows for the words that
 * contain the character. It is recomputed — never incremented — so the table
 * cannot drift from its source, and a parity test can compare the two exactly.
 *
 * The write happens inside the caller's transaction (the same one that wrote the
 * SRS row), so there is no window where the two disagree. Nothing else in the
 * app may insert, update or delete a `CharacterProgress` row.
 */
import type { Prisma } from "@prisma/client";
import { SKILL_DIMENSIONS } from "@mandarin/shared-constants";

/** The recognition SRS fields a projection is derived from. */
export interface RecognitionSourceRow {
  studyCount: number;
  correctCount: number;
  lapses: number;
  nextReview: Date;
  intervalDays: number;
}

/** The `CharacterProgress` fields the projection owns. */
export interface CharacterProjection {
  studyCount: number;
  correctCount: number;
  confidence: number;
  nextReview: Date | null;
  currentDelay: number | null;
  lapseCount: number;
}

/**
 * Derive one character's progress from the recognition rows of every word that
 * contains it. Pure: same rows in, same projection out.
 */
export function recomputeCharacterProgress(rows: RecognitionSourceRow[]): CharacterProjection {
  const studyCount = rows.reduce((total, row) => total + row.studyCount, 0);
  const correctCount = rows.reduce((total, row) => total + row.correctCount, 0);

  return {
    studyCount,
    correctCount,
    confidence: studyCount > 0 ? correctCount / studyCount : 0,
    nextReview:
      rows.length > 0 ? new Date(Math.min(...rows.map((row) => row.nextReview.getTime()))) : null,
    currentDelay: rows.length > 0 ? Math.min(...rows.map((row) => row.intervalDays)) : null,
    lapseCount: rows.reduce((total, row) => total + row.lapses, 0),
  };
}

/**
 * Reproject every character of a just-rated word. Called by the recognition
 * write path inside its transaction; the word's own SRS row has already been
 * written, so its counts are included in the recomputation.
 */
export async function projectWordRecognition(
  tx: Prisma.TransactionClient,
  { userId, wordId }: { userId: string; wordId: string },
): Promise<void> {
  const wordCharacters = await tx.wordCharacter.findMany({
    where: { wordId },
    select: { characterId: true },
  });

  for (const { characterId } of wordCharacters) {
    const containingWords = await tx.wordCharacter.findMany({
      where: { characterId },
      select: { wordId: true },
    });

    const sourceRows = await tx.srsCardState.findMany({
      where: {
        userId,
        itemType: "word",
        skillDimension: SKILL_DIMENSIONS.DIGITAL_RECOGNITION,
        itemId: { in: containingWords.map((link) => link.wordId) },
      },
      select: {
        studyCount: true,
        correctCount: true,
        lapses: true,
        nextReview: true,
        intervalDays: true,
      },
    });

    const projection = recomputeCharacterProgress(sourceRows);

    await tx.characterProgress.upsert({
      where: { userId_characterId: { userId, characterId } },
      update: projection,
      create: { userId, characterId, ...projection },
    });
  }
}
