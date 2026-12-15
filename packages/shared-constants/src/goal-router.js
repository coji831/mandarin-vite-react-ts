/**
 * Goal-based router decision matrix (Epic 30 / Story 30-1).
 *
 * Three questions — objective, target horizon and handwriting tolerance — map
 * deterministically onto one of the two learning tracks plus a weekly study-hour
 * target. The matrix lives here as ONE pure module so the client (display /
 * prefill only) and the server (authoritative recompute) cannot drift.
 *
 * The option sets are CLOSED. Owner decisions Q1/Q2/Q3 (approved 2026-12-15):
 *   - certification                        -> standard_hsk
 *   - not_sure                             -> standard_hsk, goalObjective = "not_sure"
 *   - everyday + handwriting=avoid         -> fast_casual
 *   - everyday + handwriting=want          -> standard_hsk
 *   - everyday + handwriting=some          -> fast_casual when horizon is within_3m
 *                                             or 3_to_6m, else standard_hsk
 *   - horizon -> weeklyStudyHours: within_3m=7, 3_to_6m=5, 6_to_12m=3, open=2
 *   - syllabus option: only the modelled HSK 3.0 ("2025"); never an unmodelled
 *     "HSK 2.0" choice. Surfaced only for certification.
 */

import { HSK_SYLLABUSES } from "./hsk-word-counts.js";
import { LEARNING_TRACKS } from "./learning-tracks.js";

export const GOAL_OBJECTIVES = Object.freeze({
  CERTIFICATION: "certification",
  EVERYDAY: "everyday",
  NOT_SURE: "not_sure",
});

/** The three objective values, in declaration order. */
export const GOAL_OBJECTIVE_VALUES = Object.freeze(Object.values(GOAL_OBJECTIVES));

export const GOAL_HORIZONS = Object.freeze({
  WITHIN_3M: "within_3m",
  M3_TO_6M: "3_to_6m",
  M6_TO_12M: "6_to_12m",
  OPEN: "open",
});

/** The four horizon values, in declaration order. */
export const GOAL_HORIZON_VALUES = Object.freeze(Object.values(GOAL_HORIZONS));

export const HANDWRITING_TOLERANCES = Object.freeze({
  AVOID: "avoid",
  SOME: "some",
  WANT: "want",
});

/** The three handwriting tolerance values, in declaration order. */
export const HANDWRITING_TOLERANCE_VALUES = Object.freeze(Object.values(HANDWRITING_TOLERANCES));

/** Owner-approved Q2 (2026-12-15) timeline -> weeklyStudyHours table. */
export const GOAL_STUDY_HOURS = Object.freeze({
  within_3m: 7,
  "3_to_6m": 5,
  "6_to_12m": 3,
  open: 2,
});

/**
 * Owner-approved Q3 (2026-12-15, option (a)): only the modelled HSK 3.0
 * ("2025") syllabus is offered. Derived from `HSK_SYLLABUSES` so a future
 * widening is a one-line change and there is no literal duplication. The
 * unmodelled "HSK 2.0" choice is deliberately never present.
 */
export const GOAL_ROUTER_SYLLABUSES = Object.freeze({
  HSK_2025: HSK_SYLLABUSES.HSK_2025,
});

/** The offered syllabus values, in declaration order. */
export const GOAL_ROUTER_SYLLABUS_VALUES = Object.freeze(Object.values(GOAL_ROUTER_SYLLABUSES));

/** Default syllabus preference when certification is chosen without one. */
export const DEFAULT_GOAL_ROUTER_SYLLABUS = HSK_SYLLABUSES.HSK_2025;

/**
 * @param {unknown} value
 * @returns {boolean} true when `value` is one of the three goal objectives.
 */
export function isGoalObjective(value) {
  return typeof value === "string" && GOAL_OBJECTIVE_VALUES.includes(value);
}

/**
 * @param {unknown} value
 * @returns {boolean} true when `value` is one of the four goal horizons.
 */
export function isGoalHorizon(value) {
  return typeof value === "string" && GOAL_HORIZON_VALUES.includes(value);
}

/**
 * @param {unknown} value
 * @returns {boolean} true when `value` is one of the three handwriting tolerances.
 */
export function isHandwritingTolerance(value) {
  return typeof value === "string" && HANDWRITING_TOLERANCE_VALUES.includes(value);
}

/**
 * @param {unknown} value
 * @returns {boolean} true when `value` is an offered goal-router syllabus.
 */
export function isGoalSyllabus(value) {
  return typeof value === "string" && GOAL_ROUTER_SYLLABUS_VALUES.includes(value);
}

/**
 * Validate raw goal answers at the boundary.
 *
 * `syllabusPreference` is optional and nullable. When present and non-null it
 * must be an offered syllabus value and is only allowed for the certification
 * objective. Any extra key (including `track`) is ignored and can never
 * influence the decision.
 *
 * @param {unknown} input
 * @returns
 *   | { valid: true, value: { objective: string, horizon: string, handwriting: string, syllabusPreference: string | null } }
 *   | { valid: false, errors: Array<{ field: "objective" | "horizon" | "handwriting" | "syllabusPreference", message: string }> }
 */
export function validateGoalAnswers(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return {
      valid: false,
      errors: [{ field: "objective", message: "Goal answers must be an object" }],
    };
  }

  const { objective, horizon, handwriting, syllabusPreference } = input;
  const errors = [];

  if (!isGoalObjective(objective)) {
    errors.push({
      field: "objective",
      message: `objective must be one of '${GOAL_OBJECTIVE_VALUES.join("', '")}'`,
    });
  }
  if (!isGoalHorizon(horizon)) {
    errors.push({
      field: "horizon",
      message: `horizon must be one of '${GOAL_HORIZON_VALUES.join("', '")}'`,
    });
  }
  if (!isHandwritingTolerance(handwriting)) {
    errors.push({
      field: "handwriting",
      message: `handwriting must be one of '${HANDWRITING_TOLERANCE_VALUES.join("', '")}'`,
    });
  }

  const hasSyllabus = syllabusPreference !== undefined && syllabusPreference !== null;
  if (hasSyllabus) {
    if (!isGoalSyllabus(syllabusPreference)) {
      errors.push({
        field: "syllabusPreference",
        message: `syllabusPreference must be one of '${GOAL_ROUTER_SYLLABUS_VALUES.join("', '")}'`,
      });
    } else if (objective !== GOAL_OBJECTIVES.CERTIFICATION) {
      errors.push({
        field: "syllabusPreference",
        message: "Syllabus preference is only allowed for certification",
      });
    }
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  const normalizedSyllabus =
    objective === GOAL_OBJECTIVES.CERTIFICATION
      ? hasSyllabus
        ? syllabusPreference
        : DEFAULT_GOAL_ROUTER_SYLLABUS
      : null;

  return {
    valid: true,
    value: {
      objective,
      horizon,
      handwriting,
      syllabusPreference: normalizedSyllabus,
    },
  };
}

/**
 * Pure decision function over the approved 36-cell matrix.
 *
 * Accepts the raw or normalized answer object `{ objective, horizon,
 * handwriting, syllabusPreference? }`. Validates via `validateGoalAnswers`
 * and throws a `RangeError` (joined messages) when invalid.
 *
 * @param {unknown} answers
 * @returns {{ track: string, weeklyStudyHours: number, syllabusPreference: string | null, goalObjective: string }}
 */
export function decideGoal(answers) {
  const validated = validateGoalAnswers(answers);
  if (!validated.valid) {
    throw new RangeError(validated.errors.map((error) => error.message).join("; "));
  }

  const { objective, horizon, handwriting, syllabusPreference } = validated.value;

  let track;
  if (objective === GOAL_OBJECTIVES.CERTIFICATION || objective === GOAL_OBJECTIVES.NOT_SURE) {
    track = LEARNING_TRACKS.STANDARD_HSK;
  } else if (handwriting === HANDWRITING_TOLERANCES.AVOID) {
    track = LEARNING_TRACKS.FAST_CASUAL;
  } else if (handwriting === HANDWRITING_TOLERANCES.WANT) {
    track = LEARNING_TRACKS.STANDARD_HSK;
  } else {
    const isShortHorizon =
      horizon === GOAL_HORIZONS.WITHIN_3M || horizon === GOAL_HORIZONS.M3_TO_6M;
    track = isShortHorizon ? LEARNING_TRACKS.FAST_CASUAL : LEARNING_TRACKS.STANDARD_HSK;
  }

  return {
    track,
    weeklyStudyHours: GOAL_STUDY_HOURS[horizon],
    syllabusPreference,
    goalObjective: objective,
  };
}
