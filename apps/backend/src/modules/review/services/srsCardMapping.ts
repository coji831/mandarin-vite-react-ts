/**
 * @file apps/backend/src/modules/review/services/srsCardMapping.ts
 * @description Maps `SrsCardState` rows to ts-fsrs cards (scheduler input) and back (scheduler output)
 * for Epic 45 / Story 45-04.
 *
 * Input mapping (`srsRowToCard`):
 * - No row, or a row with `studyCount` 0: a New card from `createCard(now)`.
 * - A legacy reviewed row (`difficulty` 0 and `studyCount` > 0): rows written before FSRS scheduling.
 *   They are treated as an existing Review-state card under interval-as-stability:
 *   `stability = intervalDays`, `difficulty = LEGACY_REVIEW_DIFFICULTY`, `due` unchanged (`nextReview`).
 * - An FSRS-scheduled row (`difficulty` > 0): the stored ts-fsrs fields map back one-to-one.
 *
 * `reps` has no column, so it is derived from `studyCount` (both count ratings). `learning_steps`
 * has no column and is 0 on every mapped card.
 *
 * Output mapping (`srsCardColumns`): the columns the scheduler writes back to `SrsCardState`.
 */
import type { SrsState } from "@prisma/client";
import { createCard, type Card } from "@mandarin/srs-core";
import type { SrsRecord } from "../types/review.js";

/** Difficulty given to a legacy reviewed row under interval-as-stability (owner decision, 45-04). */
export const LEGACY_REVIEW_DIFFICULTY = 5;

/** Indexed by ts-fsrs `State` value: New = 0, Learning = 1, Review = 2, Relearning = 3. */
const SRS_STATE_BY_FSRS_STATE: readonly SrsState[] = ["New", "Learning", "Review", "Relearning"];

const FSRS_STATE_BY_SRS_STATE: Record<SrsState, Card["state"]> = {
  New: 0,
  Learning: 1,
  Review: 2,
  Relearning: 3,
};

/** The `SrsCardState` columns the scheduler writes after a review. */
export interface SrsCardColumns {
  state: SrsState;
  stabilityDays: number;
  difficulty: number;
  elapsedDays: number;
  scheduledDays: number;
  lapses: number;
}

/**
 * Builds the ts-fsrs card the scheduler reviews from the stored row, at `now` for a new card.
 * Pure: no I/O.
 */
export function srsRowToCard(row: SrsRecord | null, now: Date): Card {
  if (!row || row.studyCount <= 0) {
    return createCard(now);
  }

  const lastReview = row.lastReviewed ?? undefined;
  const lapses = row.lapses ?? 0;

  if ((row.difficulty ?? 0) === 0) {
    return {
      ...createCard(now),
      due: row.nextReview,
      stability: row.intervalDays,
      difficulty: LEGACY_REVIEW_DIFFICULTY,
      elapsed_days: 0,
      scheduled_days: row.intervalDays,
      reps: row.studyCount,
      lapses,
      state: FSRS_STATE_BY_SRS_STATE.Review,
      last_review: lastReview,
    };
  }

  return {
    ...createCard(now),
    due: row.nextReview,
    stability: row.stabilityDays ?? 0,
    difficulty: row.difficulty ?? 0,
    elapsed_days: row.elapsedDays ?? 0,
    scheduled_days: row.scheduledDays ?? 0,
    reps: row.studyCount,
    lapses,
    state: FSRS_STATE_BY_SRS_STATE[row.state ?? "New"],
    last_review: lastReview,
  };
}

/** Maps a scheduled ts-fsrs card to the `SrsCardState` columns it persists. Pure. */
export function srsCardColumns(card: Card): SrsCardColumns {
  return {
    state: SRS_STATE_BY_FSRS_STATE[card.state],
    stabilityDays: card.stability,
    difficulty: card.difficulty,
    elapsedDays: card.elapsed_days,
    scheduledDays: card.scheduled_days,
    lapses: card.lapses,
  };
}
