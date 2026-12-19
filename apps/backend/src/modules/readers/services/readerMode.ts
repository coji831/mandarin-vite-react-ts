/**
 * @file apps/backend/src/modules/readers/services/readerMode.ts
 * @description Pure reader render-mode resolver (Epic 39 / Story 39-1).
 *
 * One place derives the passage render mode from the learner's track, the
 * pivot signal and mastery evidence. Pure: no Prisma, no request object, no
 * I/O. Callers pass the values in. The mastery predicate is the shared
 * `isMastered` from `@mandarin/shared-constants` (Epic 35 owns the rule);
 * this module declares no local mastery rule and does not read the pivot
 * threshold, which Epic 40 owns.
 */
import { LEARNING_TRACKS, isMastered, type MasteryEvidence } from "@mandarin/shared-constants";

/** Wire values for the render mode (the epic names, not research aliases). */
export const READER_MODES = Object.freeze({
  PINYIN_ASSISTED: "pinyin_assisted",
  ROLLING_PREVIEW: "rolling_preview",
  CLEAN_HANZI: "clean_hanzi",
} as const);

export type ReaderMode = (typeof READER_MODES)[keyof typeof READER_MODES];

/** Inputs to `resolveReaderMode`. `track` is `null` for a guest or an unchosen track. */
export interface ReaderModeInput {
  readonly track: string | null;
  readonly pivotReached: boolean;
  readonly hasMasteredAudioSpoken: boolean;
}

/**
 * Resolve the render mode. Precedence:
 *  1. `pivotReached` -> `clean_hanzi`
 *  2. `standard_hsk` -> `clean_hanzi`
 *  3. `fast_casual` AND `hasMasteredAudioSpoken` -> `rolling_preview`
 *  4. otherwise (including a `null` track and a guest) -> `pinyin_assisted`
 */
export function resolveReaderMode(input: ReaderModeInput): ReaderMode {
  if (input.pivotReached) return READER_MODES.CLEAN_HANZI;
  if (input.track === LEARNING_TRACKS.STANDARD_HSK) return READER_MODES.CLEAN_HANZI;
  if (input.track === LEARNING_TRACKS.FAST_CASUAL && input.hasMasteredAudioSpoken) {
    return READER_MODES.ROLLING_PREVIEW;
  }
  return READER_MODES.PINYIN_ASSISTED;
}

/**
 * True when at least one evidence row is a mastered `audio_spoken` item. The
 * shared `isMastered` predicate already rejects every other dimension, so rows
 * for `digital_recognition` or `handwriting` never count.
 */
export function hasMasteredAudioSpoken(evidence: readonly MasteryEvidence[]): boolean {
  return evidence.some((row) => isMastered(row));
}
