/**
 * Learning tracks (Epic 27, BM-4).
 *
 * Two tracks over one vocabulary layer: Fast Casual (80/20/0, spoken-first) and
 * Standard HSK (balanced, certification-first). The set is CLOSED; `null` on the
 * learner means "not chosen yet" and is never rendered as a track.
 *
 * History is append-only: `LearnerTrackHistory` records every switch with its
 * source, so the bridge direction is measurable rather than inferred.
 */

export const LEARNING_TRACKS = Object.freeze({
  FAST_CASUAL: "fast_casual",
  STANDARD_HSK: "standard_hsk",
});

/** The two track values, in declaration order. */
export const LEARNING_TRACK_VALUES = Object.freeze(Object.values(LEARNING_TRACKS));

/** Why a track was set. Free-form strings are rejected at the service boundary. */
export const TRACK_SOURCES = Object.freeze({
  GOAL_ROUTER: "goal_router",
  MANUAL: "manual",
  MIGRATION: "migration",
  /** Epic 41 (additive): the Fast Casual to Standard HSK bridge confirm (Story 41-4). */
  BRIDGE: "bridge",
});

/** The permitted `source` values, in declaration order. */
export const TRACK_SOURCE_VALUES = Object.freeze(Object.values(TRACK_SOURCES));

/**
 * @param {unknown} value
 * @returns {boolean} true when `value` is one of the two learning tracks.
 */
export function isLearningTrack(value) {
  return typeof value === "string" && LEARNING_TRACK_VALUES.includes(value);
}
