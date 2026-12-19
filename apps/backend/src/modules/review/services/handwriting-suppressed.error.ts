/**
 * @file apps/backend/src/modules/review/services/handwriting-suppressed.error.ts
 * @description The one `HANDWRITING_SUPPRESSED` domain error: thrown by every
 * write path (`HandwritingRatingService`, `ReviewService.recordRating`) and by
 * the quiz pool when the learner's track is `fast_casual` (Epic 36 / Epic 38).
 * Controllers map it to 403 `HANDWRITING_SUPPRESSED`.
 */

/** Thrown when the learner's track is `fast_casual` and writing is requested. */
export class HandwritingSuppressedError extends Error {
  constructor() {
    super("Failed to rate handwriting: track suppresses handwriting");
    this.name = "HandwritingSuppressedError";
  }
}

/** The track that closes every writing path. */
export const WRITING_SUPPRESSED_TRACK = "fast_casual";
