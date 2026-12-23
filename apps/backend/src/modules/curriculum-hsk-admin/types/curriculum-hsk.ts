/**
 * @file apps/backend/src/modules/curriculum-hsk-admin/types/curriculum-hsk.ts
 * @description Epic 48 / Story 48-2 (curriculum edit): the HSK-level representation an admin edit
 *   writes. `Word.hskLevel` is the word's primary level and must equal the minimum of its
 *   `WordHskLevel` rows (the invariant `prisma/seed.ts` verifies after every seed). `Character.hskLevel`
 *   mirrors its single `CharacterHskLevel` row. The admin edit writes both sides in one transaction.
 */

/** Lowest HSK level an admin may write. Matches the lowest level in `content/seed/phase2`. */
export const CURRICULUM_HSK_LEVEL_MIN = 1;

/**
 * Highest HSK level an admin may write. Matches the highest level in `content/seed/phase2`
 * (`words.json`, `word-hsk-levels.json`, `character-hsk-levels.json`). Raise it only with the seed.
 */
export const CURRICULUM_HSK_LEVEL_MAX = 7;

/** `hskVersion` for a `WordHskLevel` row the edit creates; the same default `mapWordHskLevels` uses. */
export const WORD_HSK_VERSION_DEFAULT = "3.0";

/** The curriculum edit's `AuditLog.targetType` values. */
export const CURRICULUM_WORD_TARGET_TYPE = "word";
export const CURRICULUM_CHARACTER_TARGET_TYPE = "character";

/** The result of a successful word edit. */
export interface WordHskLevelRow {
  wordId: string;
  hskLevel: number;
}

/** The result of a successful character edit. */
export interface CharacterHskLevelRow {
  characterId: string;
  hskLevel: number;
}

/** The target id does not exist. Mapped to 404 by the controller. */
export class CurriculumItemNotFoundError extends Error {
  constructor(readonly kind: "word" | "character") {
    super(`Failed to update curriculum HSK level: ${kind} not found`);
    this.name = "CurriculumItemNotFoundError";
  }
}

/**
 * The word has more than one `WordHskLevel` row, so a single-level edit would silently drop tags.
 * Mapped to 409 by the controller; the owner decides how multi-tagged words are edited.
 */
export class CurriculumMultiTagConflictError extends Error {
  constructor(readonly wordId: string) {
    super("Failed to update curriculum HSK level: word has more than one HSK tag");
    this.name = "CurriculumMultiTagConflictError";
  }
}
