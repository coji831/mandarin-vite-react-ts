/**
 * @file apps/backend/src/modules/review/services/srs-fitting.ts
 * @description Pure helpers for the per-user FSRS fitting job (Epic 45 / Story 45-05).
 *   No I/O: the floor, the harvest cutoff, the monthly / review-doubling cadence, and the
 *   conversion of `review_rating` activity rows into `@open-spaced-repetition/binding` items.
 */
import { FSRSBindingItem, FSRSBindingReview } from "@open-spaced-repetition/binding";

/**
 * Minimum `review_rating` events before a fit runs. The optimizer refuses shapes below its own
 * minimum (it raises NotEnoughData), so the floor sits at the smallest accepted size found by the
 * probe: 2000. Sizes between 800 and 2000 were not bisected, so 2000 is the accepted floor, not a
 * tuned minimum.
 */
export const MIN_REVIEWS_FOR_FIT = 2000;

/** Optimizer model. FSRS-6 yields the 21 weights `@mandarin/srs-core` validates. */
export const FIT_MODEL_VERSION = "FSRS-6";

const DAY_MS = 86_400_000;

/** FSRS-6 grade for each product grade. `Hard` (2) is never emitted by the product. */
const RATING_TO_FSRS: Readonly<Record<string, number>> = Object.freeze({
  again: 1,
  good: 3,
  easy: 4,
});

/** The ActivityEvent type the fitting job reads (epic 32 substrate). */
export const REVIEW_RATING_EVENT = "review_rating";

/** A `review_rating` activity row as the activity reader returns it. */
export interface ReviewRatingRow {
  createdAt: Date;
  payload: unknown;
}

/**
 * The activity read surface the fitting job depends on. `ActivityService` satisfies it; the review
 * module reads ActivityEvent only through the activity module's public service, never its Prisma.
 */
export interface ReviewRatingReader {
  countEventsSince(userId: string, type: string, since: Date): Promise<number>;
  listEventsSince(userId: string, type: string, since: Date): Promise<ReviewRatingRow[]>;
}

/** The last successful fit's cadence state. */
export interface LastFitState {
  fittedAt: Date;
  reviewCountAtFit: number;
}

/**
 * Add calendar months in UTC, clamping the day to the target month's last day
 * (Jan 31 + 1 month = Feb 28/29). Copied from the activity retention helper so the review module
 * does not import across modules; the copy is covered by its own test.
 */
export function addMonthsUtc(date: Date, months: number): Date {
  const targetMonthIndex = date.getUTCMonth() + months;
  const targetYear = date.getUTCFullYear() + Math.floor(targetMonthIndex / 12);
  const targetMonth = ((targetMonthIndex % 12) + 12) % 12;
  const lastDayOfTargetMonth = new Date(Date.UTC(targetYear, targetMonth + 1, 0)).getUTCDate();
  const day = Math.min(date.getUTCDate(), lastDayOfTargetMonth);
  return new Date(
    Date.UTC(
      targetYear,
      targetMonth,
      day,
      date.getUTCHours(),
      date.getUTCMinutes(),
      date.getUTCSeconds(),
      date.getUTCMilliseconds(),
    ),
  );
}

/**
 * Earliest `createdAt` the harvest reads. Equal to the ActivityEvent retention cutoff
 * (`ACTIVITY_EVENT_TTL_MONTHS`, default 24, range 12-24), so the job never reads a row that
 * retention would already have removed.
 */
export function harvestCutoff(now: Date, ttlMonths: number): Date {
  return addMonthsUtc(now, -ttlMonths);
}

/**
 * Whether a fit is due. No prior fit: due. Otherwise due when a calendar month has passed since
 * the last fit, or when the review count has at least doubled since that fit.
 */
export function isFitDue(args: {
  now: Date;
  reviewCount: number;
  last: LastFitState | null;
}): boolean {
  const { now, reviewCount, last } = args;
  if (last === null) {
    return true;
  }
  if (now.getTime() >= addMonthsUtc(last.fittedAt, 1).getTime()) {
    return true;
  }
  return reviewCount >= 2 * last.reviewCountAtFit;
}

/** The card identity a fit groups on: the SRS card key (`itemType`, `itemId`, `skillDimension`). */
function cardKey(itemType: string, itemId: string, skillDimension: unknown): string {
  const dimension = typeof skillDimension === "string" ? skillDimension : "";
  return `${itemType}:${itemId}:${dimension}`;
}

export interface BuildFitItemsResult {
  items: FSRSBindingItem[];
  /** Rows dropped because the payload was not a valid review rating. */
  skippedRows: number;
}

/**
 * Group `review_rating` rows into one binding item per SRS card, ordered by time. The first review
 * of a card has `deltaT` 0 (binding contract); each later review's `deltaT` is the whole days since
 * the previous review of that card. A row with a missing identity or an unknown rating is skipped.
 */
export function buildFitItems(rows: readonly ReviewRatingRow[]): BuildFitItemsResult {
  const ordered = [...rows].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  const byCard = new Map<string, { rating: number; at: number }[]>();
  let skippedRows = 0;

  for (const row of ordered) {
    const payload = row.payload as Record<string, unknown> | null;
    const itemType = payload?.itemType;
    const itemId = payload?.itemId;
    const rating = payload?.rating;
    const fsrsRating = typeof rating === "string" ? RATING_TO_FSRS[rating] : undefined;
    if (
      typeof itemType !== "string" ||
      itemType.length === 0 ||
      typeof itemId !== "string" ||
      itemId.length === 0 ||
      fsrsRating === undefined
    ) {
      skippedRows += 1;
      continue;
    }
    const key = cardKey(itemType, itemId, payload?.skillDimension);
    const reviews = byCard.get(key) ?? [];
    reviews.push({ rating: fsrsRating, at: row.createdAt.getTime() });
    byCard.set(key, reviews);
  }

  const items: FSRSBindingItem[] = [];
  for (const reviews of byCard.values()) {
    const bindingReviews = reviews.map(
      (review, index) =>
        new FSRSBindingReview(
          review.rating,
          index === 0 ? 0 : Math.max(0, Math.floor((review.at - reviews[index - 1].at) / DAY_MS)),
        ),
    );
    items.push(new FSRSBindingItem(bindingReviews));
  }
  return { items, skippedRows };
}
