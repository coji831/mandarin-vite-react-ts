/**
 * Study band contract (Epic 35 / Story 35-1, D5).
 *
 * The Standard HSK loop splits each queue into three skill-mode bands; each
 * band's share of the queue must stay inside these bounds. The set is CLOSED
 * and values are the wire enum (snake_case).
 */

export const STUDY_SKILL_MODES = Object.freeze({
  LISTENING_SPEAKING: "listening_speaking",
  READING_RECOGNITION: "reading_recognition",
  WRITING: "writing",
});

/** The three skill-mode values, in declaration order. */
export const STUDY_SKILL_MODE_VALUES = Object.freeze(Object.values(STUDY_SKILL_MODES));

/**
 * Inclusive band bounds as a share of the queue:
 * listening_speaking 0.40–0.50, reading_recognition 0.40–0.45, writing 0.10–0.15.
 */
export const STUDY_BAND_BOUNDS = Object.freeze({
  [STUDY_SKILL_MODES.LISTENING_SPEAKING]: Object.freeze({ min: 0.4, max: 0.5 }),
  [STUDY_SKILL_MODES.READING_RECOGNITION]: Object.freeze({ min: 0.4, max: 0.45 }),
  [STUDY_SKILL_MODES.WRITING]: Object.freeze({ min: 0.1, max: 0.15 }),
});

/**
 * Fast Casual band bounds (Epic 38 / Story 38-1). Listening/speaking-heavy,
 * no writing: listening_speaking 0.75–0.85, reading_recognition 0.15–0.25,
 * writing exactly 0. The three bands sum to 1.
 */
export const FAST_CASUAL_BAND_BOUNDS = Object.freeze({
  [STUDY_SKILL_MODES.LISTENING_SPEAKING]: Object.freeze({ min: 0.75, max: 0.85 }),
  [STUDY_SKILL_MODES.READING_RECOGNITION]: Object.freeze({ min: 0.15, max: 0.25 }),
  [STUDY_SKILL_MODES.WRITING]: Object.freeze({ min: 0, max: 0 }),
});

/**
 * Fast Casual post-pivot band bounds (Epic 40 / Story 40-2). Selected only when
 * the learner has pivoted (`pivoted` predicate, Story 40-1): listening_speaking
 * 0.65–0.70, reading_recognition 0.30–0.35, writing exactly 0. The three bands
 * sum to 1. The pre-pivot `FAST_CASUAL_BAND_BOUNDS` is unchanged.
 */
export const FAST_CASUAL_POST_PIVOT_BAND_BOUNDS = Object.freeze({
  [STUDY_SKILL_MODES.LISTENING_SPEAKING]: Object.freeze({ min: 0.65, max: 0.7 }),
  [STUDY_SKILL_MODES.READING_RECOGNITION]: Object.freeze({ min: 0.3, max: 0.35 }),
  [STUDY_SKILL_MODES.WRITING]: Object.freeze({ min: 0, max: 0 }),
});

/** Fast Casual per-item response window, in milliseconds. */
export const FAST_CASUAL_RESPONSE_WINDOW_MS = 5000;
