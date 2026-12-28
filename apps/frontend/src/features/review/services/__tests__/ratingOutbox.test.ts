/**
 * @file features/review/services/__tests__/ratingOutbox.test.ts
 * @description The outbox sends two kinds of entry in order: a review rating (`recordRating`) and a handwriting
 *   self-grade (`rateHandwriting`, Epic 51 / Story 51-7). A transient failure keeps the entry for the next send; a
 *   permanent rejection drops it.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";

const mocks = vi.hoisted(() => ({
  recordRating: vi.fn(),
  rateHandwriting: vi.fn(),
}));

vi.mock("../reviewService", () => ({
  reviewService: { recordRating: mocks.recordRating },
}));
vi.mock("../../../writing-practice/services/handwritingService", () => ({
  rateHandwriting: mocks.rateHandwriting,
}));

import {
  addPendingRating,
  readPendingRatings,
  sendPendingRatings,
  sendPendingRatingsReport,
  type PendingRating,
} from "../ratingOutbox";

const USER = "user-outbox";

const review: PendingRating = { itemType: "word", itemId: "word-ni", rating: "good" };
const handwriting: PendingRating = {
  itemType: "character",
  itemId: "大",
  handwriting: { mode: "clean_recall", selfGrade: "needs_practice" },
};

function httpError(status: number): Error {
  return Object.assign(new Error(`HTTP ${status}`), { status });
}

describe("ratingOutbox", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    mocks.recordRating.mockResolvedValue({});
    mocks.rateHandwriting.mockResolvedValue(undefined);
  });

  it("sends a handwriting entry through rateHandwriting with the self-grade body", async () => {
    addPendingRating(USER, handwriting);

    const remaining = await sendPendingRatings(USER);

    expect(remaining).toBe(0);
    expect(mocks.rateHandwriting).toHaveBeenCalledWith({
      itemType: "character",
      itemId: "大",
      mode: "clean_recall",
      self_grade: "needs_practice",
    });
    expect(mocks.recordRating).not.toHaveBeenCalled();
    expect(readPendingRatings(USER)).toEqual([]);
  });

  it("sends a review entry through recordRating, in order with handwriting entries", async () => {
    addPendingRating(USER, review);
    addPendingRating(USER, handwriting);

    await sendPendingRatings(USER);

    expect(mocks.recordRating).toHaveBeenCalledWith("word", "word-ni", "good", undefined);
    expect(mocks.rateHandwriting).toHaveBeenCalledTimes(1);
    expect(mocks.recordRating.mock.invocationCallOrder[0]).toBeLessThan(
      mocks.rateHandwriting.mock.invocationCallOrder[0],
    );
  });

  it("keeps a handwriting entry when the save fails transiently and sends it again later", async () => {
    addPendingRating(USER, handwriting);
    mocks.rateHandwriting.mockRejectedValueOnce(httpError(500));

    const remaining = await sendPendingRatings(USER);

    expect(remaining).toBe(1);
    expect(readPendingRatings(USER)).toEqual([handwriting]);

    mocks.rateHandwriting.mockResolvedValueOnce(undefined);
    expect(await sendPendingRatings(USER)).toBe(0);
  });

  it("drops a handwriting entry the server rejects permanently (422, not in the subset)", async () => {
    addPendingRating(USER, handwriting);
    mocks.rateHandwriting.mockRejectedValueOnce(httpError(422));

    expect(await sendPendingRatings(USER)).toBe(0);
    expect(readPendingRatings(USER)).toEqual([]);
  });

  // Story 51-9: the report tells a run whether the send stopped on an expired sign-in.
  describe("sendPendingRatingsReport", () => {
    it("reports authFailed and keeps the entry when the sign-in has ended (401)", async () => {
      addPendingRating(USER, review);
      mocks.recordRating.mockRejectedValueOnce(httpError(401));

      expect(await sendPendingRatingsReport(USER)).toEqual({ left: 1, authFailed: true });
      expect(readPendingRatings(USER)).toEqual([review]);
    });

    it("reports not authFailed for a transient failure, which keeps the entry", async () => {
      addPendingRating(USER, review);
      mocks.recordRating.mockRejectedValueOnce(httpError(500));

      expect(await sendPendingRatingsReport(USER)).toEqual({ left: 1, authFailed: false });
    });

    it("reports a clean send with nothing left", async () => {
      addPendingRating(USER, review);

      expect(await sendPendingRatingsReport(USER)).toEqual({ left: 0, authFailed: false });
    });

    it("drops a permanent rejection without marking the sign-in ended", async () => {
      addPendingRating(USER, review);
      mocks.recordRating.mockRejectedValueOnce(httpError(400));

      expect(await sendPendingRatingsReport(USER)).toEqual({ left: 0, authFailed: false });
    });
  });
});
