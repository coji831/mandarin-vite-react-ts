/**
 * SRS skill dimensions (Epic 27).
 *
 * One lexical item is learnable four ways, and each way schedules independently.
 * The set is CLOSED: a fifth dimension is a schema decision, not a string
 * literal at a call site. `SrsCardState.skillDimension` is nullable, and `null`
 * means "legacy row studied before dimensions existed" — it is not a member of
 * this set.
 *
 * The same strings are declared in `apps/backend/prisma/schema.prisma`'s
 * `SrsCardState.itemType`/`skillDimension` comments; keep them in step.
 */

export const SKILL_DIMENSIONS = Object.freeze({
  AUDIO_SPOKEN: "audio_spoken",
  DIGITAL_RECOGNITION: "digital_recognition",
  HANDWRITING: "handwriting",
  GRAMMAR_USAGE: "grammar_usage",
});

/** The four dimension values, in declaration order. */
export const SKILL_DIMENSION_VALUES = Object.freeze(Object.values(SKILL_DIMENSIONS));

/** Every SRS subject kind. `word` is Epic 27's first-class lexical item. */
export const SRS_ITEM_TYPES = Object.freeze([
  "pinyin-syllable",
  "tone-syllable",
  "radical",
  "character-radical",
  "word",
]);

/**
 * @param {unknown} value
 * @returns {boolean} true when `value` is one of the four skill dimensions.
 */
export function isSkillDimension(value) {
  return typeof value === "string" && SKILL_DIMENSION_VALUES.includes(value);
}

/**
 * Review item-type aliases (Epic 35 / Story 35-1, D7).
 *
 * One canonical set (`SRS_ITEM_TYPES`); legacy call sites sent short or plural
 * forms. The map is closed — an unknown value normalizes to `null`.
 */
export const REVIEW_ITEM_TYPE_ALIASES = Object.freeze({
  pinyin: "pinyin-syllable",
  tone: "tone-syllable",
  tones: "tone-syllable",
  radical: "radical",
  radicals: "radical",
  char: "character-radical",
  "char-radical": "character-radical",
  character: "character-radical",
  "character-radical": "character-radical",
});

/**
 * Normalize a review item type to its canonical `SRS_ITEM_TYPES` member.
 *
 * Canonical values pass through unchanged; aliases map to their canonical
 * member; anything else (including `null`, non-strings and unknown strings)
 * returns `null`.
 *
 * @param {unknown} value
 * @returns {string | null}
 */
export function normalizeReviewItemType(value) {
  if (typeof value !== "string") return null;
  if (SRS_ITEM_TYPES.includes(value)) return value;
  return Object.prototype.hasOwnProperty.call(REVIEW_ITEM_TYPE_ALIASES, value)
    ? REVIEW_ITEM_TYPE_ALIASES[value]
    : null;
}
