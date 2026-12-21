/**
 * @file apps/backend/src/modules/review/services/__tests__/SrsFittingService.test.ts
 * @description Epic 45 / Story 45-05: fitting job over fixture `review_rating` rows. Covers the
 *   2000-review floor, the monthly and review-doubling cadence, invalid optimizer output (no write),
 *   the harvest window, and the review-to-binding item conversion. No live DB, no wall clock.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { DEFAULT_PARAMS, FSRS_WEIGHT_COUNT } from "@mandarin/srs-core";
import type { FSRSBindingItem } from "@open-spaced-repetition/binding";

vi.mock("../../../../shared/utils/logger.js", () => ({
  createLogger: () => ({ warn: vi.fn(), info: vi.fn(), error: vi.fn() }),
}));

import { SrsFittingService, type WeightOptimizer } from "../SrsFittingService.js";
import {
  MIN_REVIEWS_FOR_FIT,
  addMonthsUtc,
  buildFitItems,
  harvestCutoff,
  isFitDue,
  type ReviewRatingRow,
} from "../srs-fitting.js";

const NOW = new Date("2026-12-21T12:00:00.000Z");
const USER = "user-1";
const TTL_MONTHS = 24;
const VALID_WEIGHTS = Array.from({ length: FSRS_WEIGHT_COUNT }, (_, i) => 0.1 + i * 0.01);

/** Fixture `review_rating` rows: `count` events spread over `count` cards, oldest first. */
function fixtureRows(count: number): ReviewRatingRow[] {
  const ratings = ["again", "good", "easy"];
  return Array.from({ length: count }, (_, i) => ({
    createdAt: new Date(NOW.getTime() - (count - i) * 60_000),
    payload: { itemType: "radical", itemId: `r-${i % 40}`, rating: ratings[i % 3] },
  }));
}

function makeDeps(overrides: {
  reviewCount: number;
  last?: { fittedAt: Date; reviewCountAtFit: number } | null;
  optimizer?: WeightOptimizer;
}) {
  const paramsRepository = {
    findFitState: vi.fn().mockResolvedValue(overrides.last ?? null),
    findParams: vi.fn().mockResolvedValue({
      requestRetention: 0.88,
      weights: [...DEFAULT_PARAMS.weights],
    }),
    saveFit: vi.fn().mockResolvedValue(undefined),
  };
  const activity = {
    countEventsSince: vi.fn().mockResolvedValue(overrides.reviewCount),
    listEventsSince: vi.fn().mockResolvedValue(fixtureRows(overrides.reviewCount)),
  };
  const optimizer = vi.fn<WeightOptimizer>(overrides.optimizer ?? (async () => VALID_WEIGHTS));
  const service = new SrsFittingService(paramsRepository as never, activity, optimizer, TTL_MONTHS);
  return { service, paramsRepository, activity, optimizer };
}

describe("SrsFittingService.fitUserIfDue (Story 45-05)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("sets the fit floor at 2000 review_rating events", () => {
    expect(MIN_REVIEWS_FOR_FIT).toBe(2000);
  });

  it("refuses below the 2000-review floor (1999 events): rejected, previous params kept, no optimizer call, no write", async () => {
    const { service, paramsRepository, optimizer, activity } = makeDeps({
      reviewCount: MIN_REVIEWS_FOR_FIT - 1,
      last: { fittedAt: addMonthsUtc(NOW, -2), reviewCountAtFit: 1500 },
    });

    const outcome = await service.fitUserIfDue(USER, NOW);

    expect(outcome).toEqual({
      status: "rejected",
      reviewCount: 1999,
      reason: "NotEnoughData: 1999 review_rating events, floor is 2000",
    });
    expect(optimizer).not.toHaveBeenCalled();
    expect(paramsRepository.saveFit).not.toHaveBeenCalled();
    expect(activity.listEventsSince).not.toHaveBeenCalled();
  });

  it("calls the optimizer at exactly the floor (2000 events) with no prior fit and writes source fitted", async () => {
    const { service, paramsRepository, optimizer } = makeDeps({
      reviewCount: MIN_REVIEWS_FOR_FIT,
    });

    const outcome = await service.fitUserIfDue(USER, NOW);

    expect(outcome).toEqual({ status: "fitted", reviewCount: 2000, fittedAt: NOW });
    expect(optimizer).toHaveBeenCalledTimes(1);
    expect(paramsRepository.saveFit).toHaveBeenCalledTimes(1);
    expect(paramsRepository.saveFit).toHaveBeenCalledWith(
      USER,
      { requestRetention: 0.88, weights: VALID_WEIGHTS },
      { fittedAt: NOW, reviewCountAtFit: 2000 },
    );
  });

  it("reads the harvest window from the ActivityEvent TTL cutoff", async () => {
    const { service, activity } = makeDeps({ reviewCount: 10 });

    await service.fitUserIfDue(USER, NOW);

    expect(activity.countEventsSince.mock.calls[0][1]).toBe("review_rating");
    const since = activity.countEventsSince.mock.calls[0][2] as Date;
    expect(since.toISOString()).toBe(addMonthsUtc(NOW, -TTL_MONTHS).toISOString());
  });

  it("is not due again when fewer than a month and fewer than double the reviews have passed", async () => {
    const { service, paramsRepository } = makeDeps({
      reviewCount: 3999,
      last: { fittedAt: addMonthsUtc(NOW, -0), reviewCountAtFit: 2000 },
    });

    const outcome = await service.fitUserIfDue(USER, NOW);

    expect(outcome).toEqual({ status: "not-due", reviewCount: 3999 });
    expect(paramsRepository.saveFit).not.toHaveBeenCalled();
  });

  it("fits when the review count doubles since the last fit, before a month has passed", async () => {
    const { service, paramsRepository } = makeDeps({
      reviewCount: 4000,
      last: { fittedAt: new Date(NOW.getTime() - 5 * 86_400_000), reviewCountAtFit: 2000 },
    });

    const outcome = await service.fitUserIfDue(USER, NOW);

    expect(outcome.status).toBe("fitted");
    expect(paramsRepository.saveFit).toHaveBeenCalledWith(USER, expect.any(Object), {
      fittedAt: NOW,
      reviewCountAtFit: 4000,
    });
  });

  it("fits monthly even when the review count has not doubled", async () => {
    const { service, paramsRepository } = makeDeps({
      reviewCount: 2050,
      last: { fittedAt: addMonthsUtc(NOW, -1), reviewCountAtFit: 2020 },
    });

    const outcome = await service.fitUserIfDue(USER, NOW);

    expect(outcome.status).toBe("fitted");
    expect(paramsRepository.saveFit).toHaveBeenCalledTimes(1);
  });

  it("writes nothing when the optimizer returns 20 weights and keeps the previous params", async () => {
    const { service, paramsRepository } = makeDeps({
      reviewCount: MIN_REVIEWS_FOR_FIT,
      optimizer: async () => VALID_WEIGHTS.slice(0, 20),
    });

    const outcome = await service.fitUserIfDue(USER, NOW);

    expect(outcome.status).toBe("rejected");
    expect(paramsRepository.saveFit).not.toHaveBeenCalled();
  });

  it("writes nothing when the optimizer returns a non-finite weight", async () => {
    const withNaN = [...VALID_WEIGHTS];
    withNaN[7] = Number.NaN;
    const { service, paramsRepository } = makeDeps({
      reviewCount: MIN_REVIEWS_FOR_FIT,
      optimizer: async () => withNaN,
    });

    const outcome = await service.fitUserIfDue(USER, NOW);

    expect(outcome.status).toBe("rejected");
    expect(paramsRepository.saveFit).not.toHaveBeenCalled();
  });

  it("writes nothing when the optimizer throws", async () => {
    const { service, paramsRepository } = makeDeps({
      reviewCount: MIN_REVIEWS_FOR_FIT,
      optimizer: async () => {
        throw new Error("optimizer failed");
      },
    });

    const outcome = await service.fitUserIfDue(USER, NOW);

    expect(outcome).toMatchObject({ status: "rejected", reason: "optimizer failed" });
    expect(paramsRepository.saveFit).not.toHaveBeenCalled();
  });

  it("refuses to run without a userId", async () => {
    const { service } = makeDeps({ reviewCount: MIN_REVIEWS_FOR_FIT });
    await expect(service.fitUserIfDue("", NOW)).rejects.toThrow("Failed to fit SRS parameters");
  });
});

describe("srs-fitting pure helpers (Story 45-05)", () => {
  it("addMonthsUtc clamps Jan 31 to the end of February", () => {
    expect(addMonthsUtc(new Date("2027-01-31T00:00:00.000Z"), 1).toISOString()).toBe(
      "2027-02-28T00:00:00.000Z",
    );
    expect(addMonthsUtc(new Date("2028-01-31T00:00:00.000Z"), 1).toISOString()).toBe(
      "2028-02-29T00:00:00.000Z",
    );
  });

  it("harvestCutoff is the retention TTL before now", () => {
    expect(harvestCutoff(NOW, 12).toISOString()).toBe("2025-12-21T12:00:00.000Z");
  });

  it("isFitDue: no prior fit is due; a fresh fit with few new reviews is not", () => {
    expect(isFitDue({ now: NOW, reviewCount: 2000, last: null })).toBe(true);
    expect(
      isFitDue({
        now: NOW,
        reviewCount: 500,
        last: { fittedAt: new Date(NOW.getTime() - 86_400_000), reviewCountAtFit: 450 },
      }),
    ).toBe(false);
  });

  it("buildFitItems groups by card, orders by time and sets deltaT (first 0, then whole days)", () => {
    const day = 86_400_000;
    const rows: ReviewRatingRow[] = [
      {
        createdAt: new Date(NOW.getTime() + 2 * day),
        payload: { itemType: "t", itemId: "a", rating: "good" },
      },
      {
        createdAt: new Date(NOW.getTime()),
        payload: { itemType: "t", itemId: "a", rating: "again" },
      },
      {
        createdAt: new Date(NOW.getTime() + day),
        payload: { itemType: "t", itemId: "b", rating: "easy" },
      },
      {
        createdAt: new Date(NOW.getTime() + day),
        payload: { itemType: "t", itemId: "a", skillDimension: "listening", rating: "good" },
      },
      {
        createdAt: new Date(NOW.getTime()),
        payload: { itemType: "t", itemId: "x", rating: "hard" },
      },
      { createdAt: new Date(NOW.getTime()), payload: { itemType: "t", rating: "good" } },
    ];

    const { items, skippedRows } = buildFitItems(rows);

    expect(skippedRows).toBe(2);
    expect(items).toHaveLength(3);
    const reviewsOf = (item: FSRSBindingItem) => item.reviews.map((r) => [r.rating, r.deltaT]);
    expect(reviewsOf(items[0])).toEqual([
      [1, 0],
      [3, 2],
    ]);
    expect(reviewsOf(items[1])).toEqual([[4, 0]]);
    expect(reviewsOf(items[2])).toEqual([[3, 0]]);
  });
});
