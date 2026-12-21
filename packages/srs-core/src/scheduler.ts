/**
 * FSRS scheduling over the pinned ts-fsrs engine.
 * Pure: no I/O, no Nest/Prisma/DOM, no wall-clock reads. Every function takes `now` explicitly.
 */
import {
  createEmptyCard,
  fsrs,
  generatorParameters,
  Rating,
  type Card,
  type FSRS,
  type Grade,
  type RecordLog,
  type RecordLogItem,
  type ReviewLogInput,
} from "ts-fsrs";
import { DEFAULT_PARAMS, assertRequestRetention, assertWeights, type SrsParams } from "./params.js";

/** The three grades the product exposes. `Hard` is never emitted (FSRS-6 grades on four). */
export type SrsGrade = "again" | "good" | "easy";

const GRADE_TO_RATING: Record<SrsGrade, Grade> = {
  again: Rating.Again,
  good: Rating.Good,
  easy: Rating.Easy,
};

export type { Card, RecordLog, RecordLogItem, ReviewLogInput };

/** A new card in the New state, due at `now`. */
export function createCard(now: Date): Card {
  return createEmptyCard(now);
}

/**
 * Builds the ts-fsrs scheduler for a parameter set. Fuzz is disabled so the output is
 * deterministic for a given (card, now, params) — required for FE/BE parity.
 */
function schedulerFor(params: SrsParams): FSRS {
  const requestRetention = assertRequestRetention(params.requestRetention);
  const weights = assertWeights(params.weights);
  return fsrs(
    generatorParameters({
      request_retention: requestRetention,
      w: [...weights],
      enable_fuzz: false,
    }),
  );
}

/** Previews the outcome of every rating for a card at `now`. Callers emit only again/good/easy. */
export function repeat(card: Card, now: Date, params: SrsParams = DEFAULT_PARAMS): RecordLog {
  return schedulerFor(params).repeat(card, now);
}

/** Applies one graded review at `now` and returns the next card plus its review log. */
export function next(
  card: Card,
  now: Date,
  grade: SrsGrade,
  params: SrsParams = DEFAULT_PARAMS,
): RecordLogItem {
  const rating = GRADE_TO_RATING[grade];
  if (rating === undefined) {
    throw new Error(`Failed to schedule review: unsupported grade "${String(grade)}"`);
  }
  return schedulerFor(params).next(card, now, rating);
}

/** Probability of recall for `card` at `now`, in [0, 1]. */
export function getRetrievability(
  card: Card,
  now: Date,
  params: SrsParams = DEFAULT_PARAMS,
): number {
  return schedulerFor(params).get_retrievability(card, now, false);
}

/** Restores the card as it was before the review recorded in `log`. */
export function rollback(card: Card, log: ReviewLogInput): Card {
  return schedulerFor(DEFAULT_PARAMS).rollback(card, log);
}
