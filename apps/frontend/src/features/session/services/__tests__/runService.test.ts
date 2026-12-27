/**
 * @file features/session/services/__tests__/runService.test.ts
 * @description Tests for the daily run's rating path (Epic 51 / Story 51-6, extended in 51-9): a signed-in rating is kept
 *   through the outbox and resolves saved only when the queue is empty; a guest rating stays in memory. A send stopped by
 *   an expired sign-in resolves expired, and the save-failure "Try again" resends the kept ratings.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import type { ReviewItem } from "../../../review/types";

const mocks = vi.hoisted(() => ({
  addPendingRating: vi.fn(),
  sendPendingRatings: vi.fn(),
  sendPendingRatingsReport: vi.fn(),
  recordGuestRating: vi.fn(),
  fetchGuestReviewItems: vi.fn(),
  fetchItems: vi.fn(),
  fetchPassages: vi.fn(),
  fetchPassageDetail: vi.fn(),
}));

vi.mock("../../../review/services/ratingOutbox", () => ({
  addPendingRating: mocks.addPendingRating,
  sendPendingRatings: mocks.sendPendingRatings,
  sendPendingRatingsReport: mocks.sendPendingRatingsReport,
}));
vi.mock("../../../review/services/guestReviewSource", () => ({
  recordGuestRating: mocks.recordGuestRating,
  fetchGuestReviewItems: mocks.fetchGuestReviewItems,
}));
vi.mock("../../../review/services/reviewService", () => ({
  reviewService: { fetchItems: mocks.fetchItems },
}));
vi.mock("../../../readers/services/passageService", () => ({
  fetchPassages: mocks.fetchPassages,
  fetchPassageDetail: mocks.fetchPassageDetail,
}));

import {
  fetchNewRunWord,
  fetchRunItems,
  fetchRunPassage,
  RUN_ITEM_COUNT,
  recordRunRating,
  recordRunWrite,
  resendKeptRatings,
} from "../runService";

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
    mocks.sendPendingRatingsReport.mockResolvedValue({ left: 0, authFailed: false });

    await expect(recordRunRating("user-1", item, "good")).resolves.toBe("saved");

    expect(mocks.addPendingRating).toHaveBeenCalledWith("user-1", {
      itemType: "word",
      itemId: "word-ni",
      rating: "good",
      skillDimension: "digital_recognition",
    });
  });

  it("resolves kept when an earlier rating is still unsent", async () => {
    mocks.addPendingRating.mockReturnValue(true);
    mocks.sendPendingRatingsReport.mockResolvedValue({ left: 1, authFailed: false });

    await expect(recordRunRating("user-1", item, "again")).resolves.toBe("kept");
  });

  it("resolves expired when the send stopped on an expired sign-in", async () => {
    mocks.addPendingRating.mockReturnValue(true);
    mocks.sendPendingRatingsReport.mockResolvedValue({ left: 1, authFailed: true });

    await expect(recordRunRating("user-1", item, "good")).resolves.toBe("expired");
  });

  it("resolves kept when the device cannot keep the rating", async () => {
    mocks.addPendingRating.mockReturnValue(false);

    await expect(recordRunRating("user-1", item, "easy")).resolves.toBe("kept");
    expect(mocks.sendPendingRatingsReport).not.toHaveBeenCalled();
  });

  it("keeps a guest rating in memory and never queues it", async () => {
    await expect(recordRunRating(null, item, "good")).resolves.toBe("saved");

    expect(mocks.recordGuestRating).toHaveBeenCalledWith("word-ni", "good");
    expect(mocks.addPendingRating).not.toHaveBeenCalled();
  });
});

describe("resendKeptRatings", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("sends the kept ratings again and resolves saved once the queue is empty", async () => {
    mocks.sendPendingRatingsReport.mockResolvedValue({ left: 0, authFailed: false });
    await expect(resendKeptRatings("user-1")).resolves.toBe("saved");
    expect(mocks.sendPendingRatingsReport).toHaveBeenCalledWith("user-1");
  });

  it("resolves kept when the send still fails, and expired when the sign-in has ended", async () => {
    mocks.sendPendingRatingsReport.mockResolvedValueOnce({ left: 1, authFailed: false });
    await expect(resendKeptRatings("user-1")).resolves.toBe("kept");
    mocks.sendPendingRatingsReport.mockResolvedValueOnce({ left: 1, authFailed: true });
    await expect(resendKeptRatings("user-1")).resolves.toBe("expired");
  });
});

describe("fetchRunItems", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("takes the fixed run count of due word items for a signed-in learner", async () => {
    mocks.fetchItems.mockResolvedValue([item]);

    await expect(fetchRunItems(true)).resolves.toEqual([item]);
    expect(mocks.fetchItems).toHaveBeenCalledWith("due", "word", RUN_ITEM_COUNT);
    expect(RUN_ITEM_COUNT).toBe(5);
  });

  it("takes the same count from the guest queue", async () => {
    mocks.fetchGuestReviewItems.mockResolvedValue([item]);

    await expect(fetchRunItems(false)).resolves.toEqual([item]);
    expect(mocks.fetchGuestReviewItems).toHaveBeenCalledWith("word", RUN_ITEM_COUNT);
  });
});

describe("fetchRunPassage (stub: replaced by epic 54)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("reads the first library passage and its first sentence", async () => {
    mocks.fetchPassages.mockResolvedValue([
      { id: "p1", knownWordRatio: 0.96 },
      { id: "p2", knownWordRatio: 0.5 },
    ]);
    mocks.fetchPassageDetail.mockResolvedValue({
      title: "Tea",
      sentences: [{ index: 0, text: "你好", pinyin: "nǐ hǎo", words: [] }],
    });

    await expect(fetchRunPassage()).resolves.toEqual({
      title: "Tea",
      knownWordRatio: 0.96,
      sentence: { index: 0, text: "你好", pinyin: "nǐ hǎo", words: [] },
    });
    expect(mocks.fetchPassageDetail).toHaveBeenCalledWith("p1");
  });

  it("resolves null when the library is empty", async () => {
    mocks.fetchPassages.mockResolvedValue([]);

    await expect(fetchRunPassage()).resolves.toBeNull();
    expect(mocks.fetchPassageDetail).not.toHaveBeenCalled();
  });
});

describe("recordRunWrite (epic 51 / story 51-7)", () => {
  beforeEach(() => {
    mocks.addPendingRating.mockReset();
    mocks.sendPendingRatings.mockReset();
  });

  it("keeps the write self-grade as a handwriting entry and resolves saved when the queue is empty", async () => {
    mocks.addPendingRating.mockReturnValue(true);
    mocks.sendPendingRatings.mockResolvedValue(0);

    await expect(recordRunWrite("user-1", "大", "got_it")).resolves.toBe(true);

    expect(mocks.addPendingRating).toHaveBeenCalledWith("user-1", {
      itemType: "character",
      itemId: "大",
      handwriting: { mode: "clean_recall", selfGrade: "got_it" },
    });
    expect(mocks.sendPendingRatings).toHaveBeenCalledWith("user-1");
  });

  it("resolves kept when the queue still holds entries after the send", async () => {
    mocks.addPendingRating.mockReturnValue(true);
    mocks.sendPendingRatings.mockResolvedValue(1);

    await expect(recordRunWrite("user-1", "大", "needs_practice")).resolves.toBe(false);
  });

  it("resolves kept without a send when the device cannot keep the entry", async () => {
    mocks.addPendingRating.mockReturnValue(false);

    await expect(recordRunWrite("user-1", "大", "needs_practice")).resolves.toBe(false);
    expect(mocks.sendPendingRatings).not.toHaveBeenCalled();
  });
});

describe("fetchNewRunWord (story 51-8)", () => {
  beforeEach(() => {
    mocks.fetchItems.mockReset();
  });

  it("returns null for a guest without reading the word queue", async () => {
    expect(await fetchNewRunWord(false)).toBeNull();
    expect(mocks.fetchItems).not.toHaveBeenCalled();
  });

  it("returns the first unstudied word from the all-word scan", async () => {
    const studied = { ...item, id: "w1", studyCount: 2 };
    const fresh = { ...item, id: "w9", studyCount: 0 };
    mocks.fetchItems.mockResolvedValueOnce([studied, fresh]);

    expect(await fetchNewRunWord(true)).toEqual(fresh);
    expect(mocks.fetchItems).toHaveBeenCalledWith("all", "word", 50);
  });

  it("returns null when every scanned word has been studied", async () => {
    mocks.fetchItems.mockResolvedValueOnce([{ ...item, studyCount: 1 }]);
    expect(await fetchNewRunWord(true)).toBeNull();
  });
});
