/**
 * @file apps/backend/src/modules/review/services/SrsFittingService.ts
 * @description Per-user FSRS parameter fitting job (Epic 45 / Story 45-05). Runs outside the request
 *   path. Floor of MIN_REVIEWS_FOR_FIT `review_rating` events; cadence monthly or at a review-count
 *   doubling since the last fit; the optimizer is `@open-spaced-repetition/binding` (FSRS-6). The
 *   returned weights must be 21 finite numbers, or nothing is written and the previous params stay.
 */
import { computeParameters, type FSRSBindingItem } from "@open-spaced-repetition/binding";
import { assertWeights } from "@mandarin/srs-core";
import { config } from "../../../shared/config/index.js";
import { createLogger } from "../../../shared/utils/logger.js";
import type { UserSrsParamsRepository } from "../repositories/UserSrsParamsRepository.js";
import {
  FIT_MODEL_VERSION,
  MIN_REVIEWS_FOR_FIT,
  REVIEW_RATING_EVENT,
  buildFitItems,
  harvestCutoff,
  isFitDue,
  type ReviewRatingReader,
} from "./srs-fitting.js";

const logger = createLogger("SrsFittingService");

/** Runs the optimizer over the binding items and resolves the fitted weight vector. */
export type WeightOptimizer = (items: FSRSBindingItem[]) => Promise<number[]>;

/**
 * Outcome of one `fitUserIfDue` call. Only `fitted` writes `UserSrsParams`. A user below
 * MIN_REVIEWS_FOR_FIT is `rejected` (the same outcome as an optimizer NotEnoughData refusal).
 */
export type FitOutcome =
  | { status: "not-due"; reviewCount: number }
  | { status: "fitted"; reviewCount: number; fittedAt: Date }
  | { status: "rejected"; reviewCount: number; reason: string };

/** Default optimizer: the Rust binding, FSRS-6, short-term memory enabled. */
export const bindingOptimizer: WeightOptimizer = (items) =>
  computeParameters(items, { modelVersion: FIT_MODEL_VERSION, enableShortTerm: true });

export class SrsFittingService {
  constructor(
    private readonly paramsRepository: UserSrsParamsRepository,
    private readonly activity: ReviewRatingReader,
    private readonly optimizer: WeightOptimizer = bindingOptimizer,
    private readonly ttlMonths: number = config.activity.eventTtlMonths,
  ) {}

  /**
   * Fit the user's parameters if the floor is met and a fit is due. A failed or invalid fit returns
   * `rejected` and leaves the stored parameters unchanged.
   */
  async fitUserIfDue(userId: string, now: Date = new Date()): Promise<FitOutcome> {
    if (!userId) {
      throw new Error("Failed to fit SRS parameters: userId is required");
    }
    const since = harvestCutoff(now, this.ttlMonths);
    const reviewCount = await this.activity.countEventsSince(userId, REVIEW_RATING_EVENT, since);
    if (reviewCount < MIN_REVIEWS_FOR_FIT) {
      const reason = `NotEnoughData: ${reviewCount} review_rating events, floor is ${MIN_REVIEWS_FOR_FIT}`;
      logger.warn(
        `Failed to fit SRS parameters for user ${userId}: ${reason}; keeping previous parameters`,
      );
      return { status: "rejected", reviewCount, reason };
    }

    const last = await this.paramsRepository.findFitState(userId);
    if (!isFitDue({ now, reviewCount, last })) {
      return { status: "not-due", reviewCount };
    }

    const rows = await this.activity.listEventsSince(userId, REVIEW_RATING_EVENT, since);
    const { items } = buildFitItems(rows);

    let weights: number[];
    try {
      weights = [...assertWeights(await this.optimizer(items))];
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      logger.warn(
        `Failed to fit SRS parameters for user ${userId}: ${reason}; keeping previous parameters`,
      );
      return { status: "rejected", reviewCount, reason };
    }

    try {
      const current = await this.paramsRepository.findParams(userId);
      await this.paramsRepository.saveFit(
        userId,
        { requestRetention: current.requestRetention, weights },
        { fittedAt: now, reviewCountAtFit: reviewCount },
      );
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      logger.warn(`Failed to save fitted SRS parameters for user ${userId}: ${reason}`);
      return { status: "rejected", reviewCount, reason };
    }

    return { status: "fitted", reviewCount, fittedAt: now };
  }
}
