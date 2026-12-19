/**
 * @file apps/backend/src/modules/readers/services/wordLookup.ts
 * @description Pure helpers for the reader word lookup (Epic 39 / Story 39-3).
 *
 * The save dimension is decided here from the learner's track, so the client
 * never supplies it. Reader saves use only `audio_spoken` and
 * `digital_recognition`; `handwriting` and `grammar_usage` are not reader save
 * targets. No Prisma, no request object, no I/O.
 */
import { LEARNING_TRACKS, SKILL_DIMENSIONS } from "@mandarin/shared-constants";
import { extractToneNumber } from "@mandarin/shared-utils";

/** Longest glyph the lookup accepts; matches the segmenter's longest-match window. Module-private. */
const WORD_GLYPH_MAX_LENGTH = 10;

/** Hanzi only: CJK Unified Ideographs and Extension A. */
const WORD_GLYPH_PATTERN = /^[\u3400-\u4dbf\u4e00-\u9fff]+$/;

/** A `Word.id` path value: letters, digits, `_` and `-`, 1 to 64 characters (for example `w_00001`). */
const WORD_ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;

/** True when `value` is a well-formed `Word.id` path segment. Anything else is rejected at the boundary. */
export function isWordId(value: string): boolean {
  return WORD_ID_PATTERN.test(value);
}

/** Reader save dimension for a track, or `null` when Save is disabled (guest or unchosen track). */
export type WordSaveDimension =
  typeof SKILL_DIMENSIONS.DIGITAL_RECOGNITION | typeof SKILL_DIMENSIONS.AUDIO_SPOKEN | null;

/**
 * True when `value` is a 1-to-`WORD_GLYPH_MAX_LENGTH` run of Hanzi. Anything
 * else is rejected at the controller boundary before the service is called.
 */
export function isWordGlyph(value: string): boolean {
  return (
    value.length > 0 && value.length <= WORD_GLYPH_MAX_LENGTH && WORD_GLYPH_PATTERN.test(value)
  );
}

/**
 * Map a learner track to the reader save dimension: `standard_hsk` saves to
 * `digital_recognition`, `fast_casual` saves to `audio_spoken`, and any other
 * value (a guest's `null`, an unchosen track) disables Save.
 */
export function saveDimensionForTrack(track: string | null): WordSaveDimension {
  if (track === LEARNING_TRACKS.STANDARD_HSK) return SKILL_DIMENSIONS.DIGITAL_RECOGNITION;
  if (track === LEARNING_TRACKS.FAST_CASUAL) return SKILL_DIMENSIONS.AUDIO_SPOKEN;
  return null;
}

/**
 * One tone number per syllable, read from a stored word pinyin. The stored
 * value may use tone marks or tone digits; the tone is taken per syllable so a
 * multi-syllable word keeps every tone. A neutral syllable is `0`, matching the
 * shared neutral-tone convention. A missing pinyin gives an empty array.
 */
export function toneNumbersFor(pinyin: string | null): number[] {
  if (pinyin === null || pinyin.trim() === "") return [];
  return pinyin
    .trim()
    .split(/\s+/)
    .map((syllable) => extractToneNumber(syllable));
}
