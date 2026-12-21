/**
 * @file apps/backend/src/modules/review/services/__tests__/ReviewService.srsScheduling.test.ts
 * @description ReviewService.recordRating on the FSRS scheduler (Epic 45 / Story 45-04).
 *
 * Covers: the learner's stored params reach srs-core; a lapse increments the `lapses` column; the
 * scheduled FSRS columns are written; a scheduling error throws and persists nothing (no fallback to
 * interval arithmetic).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { InvalidRetentionError, InvalidWeightsError, DEFAULT_PARAMS } from "@mandarin/srs-core";
import { ReviewService, type SrsParamsReader } from "../ReviewService.js";

const NOW = new Date("2026-12-21T12:00:00.000Z");

describe("ReviewService.recordRating — FSRS scheduling (Epic 45 / Story 45-04)", () => {
  let upsert: ReturnType<typeof vi.fn>;
  let findByUserAndItem: ReturnType<typeof vi.fn>;
  let activityRecord: ReturnType<typeof vi.fn>;
  let findParams: ReturnType<typeof vi.fn>;
  let service: ReviewService;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    upsert = vi.fn().mockResolvedValue({});
    findByUserAndItem = vi.fn().mockResolvedValue(null);
    activityRecord = vi.fn();
    findParams = vi.fn().mockResolvedValue(DEFAULT_PARAMS);
    const paramsReader = { findParams } as unknown as SrsParamsReader;
    service = new ReviewService(
      { findByUserAndItem, upsert } as never,
      { recordWithin: activityRecord } as never,
      null,
      paramsReader,
    );
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  function written(): Record<string, unknown> {
    return upsert.mock.calls[0][3] as Record<string, unknown>;
  }

  it("loads the learner's params for the user and schedules with them", async () => {
    await service.recordRating("user123", { itemType: "word", itemId: "w_00001", rating: "good" });

    expect(findParams).toHaveBeenCalledWith("user123");
    expect(upsert).toHaveBeenCalledTimes(1);
  });

  it("schedules a New card at the server now and writes the FSRS columns", async () => {
    const result = await service.recordRating("user123", {
      itemType: "word",
      itemId: "w_00001",
      rating: "easy",
    });

    expect(written()).toEqual(
      expect.objectContaining({
        state: "Review",
        lapses: 0,
        difficulty: expect.any(Number),
        elapsedDays: 0,
        scheduledDays: 8,
        stabilityDays: expect.any(Number),
        intervalDays: 8,
        lastReviewed: NOW,
      }),
    );
    expect(result.intervalDays).toBe(8);
    expect(result.nextReview).toEqual(written().nextReview);
  });

  it("increments lapses when a Review card is rated again", async () => {
    findByUserAndItem.mockResolvedValue({
      id: "srs-1",
      itemType: "word",
      itemId: "w_00001",
      skillDimension: null,
      studyCount: 5,
      correctCount: 4,
      lastReviewed: new Date("2026-12-18T12:00:00.000Z"),
      nextReview: new Date("2026-12-21T12:00:00.000Z"),
      intervalDays: 20,
      stabilityDays: 20,
      difficulty: 5,
      elapsedDays: 3,
      scheduledDays: 20,
      lapses: 2,
      state: "Review",
    });

    await service.recordRating("user123", { itemType: "word", itemId: "w_00001", rating: "again" });

    expect(written()).toEqual(
      expect.objectContaining({
        lapses: 3,
        state: "Relearning",
        intervalDays: 0,
      }),
    );
  });

  it("throws and persists nothing when the stored weights are invalid", async () => {
    findParams.mockResolvedValue({ requestRetention: 0.9, weights: [1, 2, 3] });

    await expect(
      service.recordRating("user123", { itemType: "word", itemId: "w_00001", rating: "good" }),
    ).rejects.toThrow(InvalidWeightsError);

    expect(upsert).not.toHaveBeenCalled();
    expect(activityRecord).not.toHaveBeenCalled();
  });

  it("throws and persists nothing when the stored retention is outside the band", async () => {
    findParams.mockResolvedValue({ requestRetention: 0.95, weights: DEFAULT_PARAMS.weights });

    await expect(
      service.recordRating("user123", { itemType: "word", itemId: "w_00001", rating: "good" }),
    ).rejects.toThrow(InvalidRetentionError);

    expect(upsert).not.toHaveBeenCalled();
    expect(activityRecord).not.toHaveBeenCalled();
  });

  it("propagates a params read failure and persists nothing", async () => {
    findParams.mockRejectedValue(new Error("Failed to load UserSrsParams"));

    await expect(
      service.recordRating("user123", { itemType: "word", itemId: "w_00001", rating: "good" }),
    ).rejects.toThrow("Failed to load UserSrsParams");

    expect(upsert).not.toHaveBeenCalled();
  });

  it("rejects the Hard rating, which is never emitted", async () => {
    await expect(
      service.recordRating("user123", { itemType: "word", itemId: "w_00001", rating: "hard" }),
    ).rejects.toThrow("rating must be 'again', 'good', or 'easy'");
    expect(upsert).not.toHaveBeenCalled();
  });
});
