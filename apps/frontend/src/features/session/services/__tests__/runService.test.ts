/**
 * @file features/session/services/__tests__/runService.test.ts
 * @description Tests for the daily run's rating path (Epic 51 / Story 51-6): a signed-in rating is kept through the
 *   outbox and resolves saved only when the queue is empty; a guest rating stays in memory.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import type { ReviewItem } from "../../../review/types";

const mocks = vi.hoisted(() => ({
  addPendingRating: vi.fn(),
  sendPendingRatings: vi.fn(),
  recordGuestRating: vi.fn(),
}));

vi.mock("../../../review/services/ratingOutbox", () => ({
  addPendingRating: mocks.addPendingRating,
  sendPendingRatings: mocks.sendPendingRatings,
}));
vi.mock("../../../review/services/guestReviewSource", () => ({
  recordGuestRating: mocks.recordGuestRating,
  fetchGuestReviewItems: vi.fn(),
}));

import { recordRunRating } from "../runService";

const item: ReviewItem = {
  id: "w1",
  itemType: "word",
  itemId: "word-ni",
  front: "nǐ",
  back: "you",
  skillDimension: "digital_recognition",
};

describe("recordRunRating", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("keeps a signed-in rating with its skill dimension and resolves saved when the queue is empty", async () => {
    mocks.addPendingRating.mockReturnValue(true);
    mocks.sendPendingRatings.mockResolvedValue(0);

    await expect(recordRunRating("user-1", item, "good")).resolves.toBe(true);

    expect(mocks.addPendingRating).toHaveBeenCalledWith("user-1", {
      itemType: "word",
      itemId: "word-ni",
      rating: "good",
      skillDimension: "digital_recognition",
    });
  });

  it("resolves kept when an earlier rating is still unsent", async () => {
    mocks.addPendingRating.mockReturnValue(true);
    mocks.sendPendingRatings.mockResolvedValue(1);

    await expect(recordRunRating("user-1", item, "again")).resolves.toBe(false);
  });

  it("resolves kept when the device cannot keep the rating", async () => {
    mocks.addPendingRating.mockReturnValue(false);

    await expect(recordRunRating("user-1", item, "easy")).resolves.toBe(false);
    expect(mocks.sendPendingRatings).not.toHaveBeenCalled();
  });

  it("keeps a guest rating in memory and never queues it", async () => {
    await expect(recordRunRating(null, item, "good")).resolves.toBe(true);

    expect(mocks.recordGuestRating).toHaveBeenCalledWith("word-ni", "good");
    expect(mocks.addPendingRating).not.toHaveBeenCalled();
  });
});
