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
