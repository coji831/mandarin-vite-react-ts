/**
 * @file apps/backend/src/config/gate-thresholds.ts
 * @description Centralized phase gate threshold constants for progression gating.
 * All threshold values live here — no magic numbers in service code.
 * Story 21.9: Phase Gate Calibration
 */

export const GATE_THRESHOLDS = {
  /** Phase 2 → 3: IME Simulator minimum correct answers (out of 25) */
  IME_SIMULATOR_MIN_SCORE: 20, // 80% (was 18 = 70%)

  /** Phase 2 → 3: Minimum characters LEARNED (CharacterProgress) before unlocking Phase 3 */
  CHARACTER_COUNT_MINIMUM: 500,

  /** Phase 3 → 4: Comprehension gate — minimum passage quiz score */
  COMPREHENSION_QUIZ_MIN_SCORE: 0.6, // 60%

  /** Phase 3 → 4: Comprehension gate — minimum known word ratio in passage */
  COMPREHENSION_KNOWN_WORD_RATIO: 0.9, // 90%

  /** Comprehension gate: number of passage questions */
  COMPREHENSION_QUESTION_COUNT: 5,

  /** Qualification quiz: number of questions */
  QUALIFICATION_QUIZ_QUESTION_COUNT: 5,

  /**
   * Tone gate (Epic 29 / Story 29-2): minimum correct tone-pair drills out of
   * 20. 16 of 20 = 80% — owner-approved 2026-12-14; pass = correctPairs >= threshold.
   */
  TONE_GATE_MIN_CORRECT_PAIRS: 16,

  /**
   * Epic 40 / Story 40-1: Fast Casual pivot to clean hànzi, counted in mastered
   * `audio_spoken` words (`isMastered`). Band ceiling 300, clamped to [200, 300]
   * by `assertPivotMasteredSpokenThreshold` at load time.
   */
  PIVOT_MASTERED_SPOKEN_MIN: 300,
} as const;

/** Inclusive load-time band for `PIVOT_MASTERED_SPOKEN_MIN` (Epic 40). */
export const PIVOT_MASTERED_SPOKEN_BAND = { min: 200, max: 300 } as const;

/**
 * Fail fast when the pivot threshold leaves its band. Runs at module load so a
 * misconfigured value stops the process before any learner is evaluated.
 */
export function assertPivotMasteredSpokenThreshold(value: number): number {
  if (
    !Number.isInteger(value) ||
    value < PIVOT_MASTERED_SPOKEN_BAND.min ||
    value > PIVOT_MASTERED_SPOKEN_BAND.max
  ) {
    throw new Error(
      `Failed to load gate thresholds: PIVOT_MASTERED_SPOKEN_MIN must be an integer within [${PIVOT_MASTERED_SPOKEN_BAND.min}, ${PIVOT_MASTERED_SPOKEN_BAND.max}], got ${value}`,
    );
  }
  return value;
}

assertPivotMasteredSpokenThreshold(GATE_THRESHOLDS.PIVOT_MASTERED_SPOKEN_MIN);
