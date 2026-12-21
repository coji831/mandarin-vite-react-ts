/**
 * @file apps/backend/src/modules/review/services/srs-fitting-batch.ts
 * @description Batch driver for the per-user FSRS fitting job (Epic 45 / Story 45-05). Run by ops
 *   from a script, never from an in-process timer (multiple API instances would double-fit). It
 *   selects candidate users at or above the review floor, then delegates every cadence and fit
 *   decision to `SrsFittingService.fitUserIfDue`. One user's failure is recorded and the batch
 *   continues.
 */
import { MIN_REVIEWS_FOR_FIT, REVIEW_RATING_EVENT, harvestCutoff } from "./srs-fitting.js";
import type { FitOutcome } from "./SrsFittingService.js";

/** Candidate read: users whose `review_rating` count in the window reaches the floor. */
export interface FitCandidateReader {
  listUserIdsWithEventCountSince(type: string, since: Date, minCount: number): Promise<string[]>;
}

/** The fit entry point. `SrsFittingService` satisfies it. */
export interface UserFitter {
  fitUserIfDue(userId: string, now?: Date): Promise<FitOutcome>;
}

export interface FitBatchOptions {
  candidates: FitCandidateReader;
  fitter: UserFitter;
  now: Date;
  ttlMonths: number;
  /** Receives one line per user and the final totals. Defaults to a no-op. */
  log?: (line: string) => void;
}

export interface FitBatchSummary {
  candidates: number;
  fitted: number;
  notDue: number;
  rejected: number;
  belowFloor: number;
  failed: number;
}

/** Message for a per-user failure, without a stack, so one bad row cannot stop the run. */
function describeError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/**
 * Run the fit over every candidate user. Candidates are read once, at or above `MIN_REVIEWS_FOR_FIT`
 * events within the ActivityEvent TTL window. A user below the floor by the time the fitter reads
 * is reported as `below-floor` by the fitter itself; the batch adds no cadence logic of its own.
 */
export async function runFitBatch(options: FitBatchOptions): Promise<FitBatchSummary> {
  const { candidates, fitter, now, ttlMonths } = options;
  const log = options.log ?? (() => undefined);

  const since = harvestCutoff(now, ttlMonths);
  const userIds = await candidates.listUserIdsWithEventCountSince(
    REVIEW_RATING_EVENT,
    since,
    MIN_REVIEWS_FOR_FIT,
  );

  const summary: FitBatchSummary = {
    candidates: userIds.length,
    fitted: 0,
    notDue: 0,
    rejected: 0,
    belowFloor: 0,
    failed: 0,
  };

  for (const userId of userIds) {
    try {
      const outcome = await fitter.fitUserIfDue(userId, now);
      switch (outcome.status) {
        case "fitted":
          summary.fitted += 1;
          break;
        case "not-due":
          summary.notDue += 1;
          break;
        case "rejected":
          summary.rejected += 1;
          break;
        case "below-floor":
          summary.belowFloor += 1;
          break;
      }
      log(`user ${userId}: ${outcome.status} (reviews ${outcome.reviewCount})`);
    } catch (error) {
      summary.failed += 1;
      log(`user ${userId}: failed (${describeError(error)})`);
    }
  }

  log(
    `fit batch done: candidates ${summary.candidates}, fitted ${summary.fitted}, ` +
      `not-due ${summary.notDue}, rejected ${summary.rejected}, below-floor ${summary.belowFloor}, ` +
      `failed ${summary.failed}`,
  );
  return summary;
}
