// @vitest-environment node
/**
 * @file features/session/services/__tests__/runService.test.ts
 * @description Tests for the daily run's rating path (Epic 51 / Story 51-6, extended in 51-9): a signed-in rating is kept
 *   through the outbox and resolves saved only when the queue is empty; a guest rating stays in memory. A send stopped by
 *   an expired sign-in resolves expired, and the save-failure "Try again" resends the kept ratings.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import type { ReviewItem } from "../../../review/types";
import type { SessionRunItem } from "@mandarin/shared-types";

const mocks = vi.hoisted(() => ({
  addPendingRating: vi.fn(),
  sendPendingRatings: vi.fn(),
  sendPendingRatingsReport: vi.fn(),
  recordGuestRating: vi.fn(),
  fetchGuestReviewItems: vi.fn(),
  fetchItems: vi.fn(),
  fetchPassages: vi.fn(),
  fetchPassageDetail: vi.fn(),
  fetchDailyStepList: vi.fn(),
}));

vi.mock("../../../today/services/dailyStepListService", () => ({
  fetchDailyStepList: mocks.fetchDailyStepList,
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
  fetchDueTomorrow,
  fetchRunPassage,
  fetchRunQueue,
  recordRunRating,
  recordRunWrite,
  resendKeptRatings,
} from "../runService";

const item: SessionRunItem = {
  id: "w1",
  itemId: "word-ni",
  character: "你",
  pinyin: "ni3",
  meaning: "you",
  isNew: false,
  skillDimension: "digital_recognition",
};

const reviewItem = (id: string): ReviewItem => ({
  id,
  itemType: "word",
  itemId: id,
  front: "你",
  back: "you",
  character: "你",
  pinyin: "ni3",
  meaning: "you",
});

describe("fetchRunQueue", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.fetchDailyStepList.mockResolvedValue({
      steps: [
        { kind: "review_due", count: 14, estimateMinutes: 8 },
        { kind: "new_words", count: 4, estimateMinutes: 4 },
      ],
      newWordsLeft: 120,
      dueTomorrow: 10,
    });
    mocks.fetchItems.mockImplementation(async (source: string) => [reviewItem(source)]);
  });

  it("a guest's word keeps its tone marks", async () => {
    mocks.fetchGuestReviewItems.mockResolvedValue([
      {
        id: "guest-word-爸",
        itemType: "word",
        itemId: "爸",
        front: "bà",
        back: "ba",
        plainPinyin: "ba",
        character: "爸",
        correctTone: 4,
      },
    ]);

    const queue = await fetchRunQueue(false, false);

    expect(queue.items[0].pinyin).toBe("bà");
  });

  it("takes the step list's counts: due words, then new ones", async () => {
    const queue = await fetchRunQueue(true, false);

    expect(mocks.fetchItems).toHaveBeenCalledWith("scheduled", "word", 14);
    expect(mocks.fetchItems).toHaveBeenCalledWith("new", "word", 4);
    expect(queue.newWordsLeft).toBe(120);
    expect(queue.items.map((i) => [i.id, i.isNew, i.pinyin])).toEqual([
      ["scheduled", false, "ni3"],
      ["new", true, "ni3"],
    ]);
  });

  it("takes a few due words and nothing new for a small run", async () => {
    await fetchRunQueue(true, true);

    expect(mocks.fetchItems).toHaveBeenCalledTimes(1);
    expect(mocks.fetchItems).toHaveBeenCalledWith("scheduled", "word", 8);
  });

  it("uses the guest queue without reading the step list", async () => {
    mocks.fetchGuestReviewItems.mockResolvedValue([reviewItem("g")]);

    const queue = await fetchRunQueue(false, false);

    expect(queue.items).toHaveLength(1);
    expect(mocks.fetchDailyStepList).not.toHaveBeenCalled();
  });

  it("reads tomorrow's count, or zero when it cannot", async () => {
    await expect(fetchDueTomorrow()).resolves.toBe(10);
    mocks.fetchDailyStepList.mockRejectedValue(new Error("offline"));
    await expect(fetchDueTomorrow()).resolves.toBe(0);
  });
});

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

describe("fetchRunPassage (Epic 54 / Story 54-6)", () => {
  const READ_LIST = {
    steps: [{ kind: "read", count: 1, estimateMinutes: 3 }],
    totalEstimateMinutes: 3,
    newWordsLeft: 0,
    dueTomorrow: 0,
    daysSinceLastActivity: null,
  };
  const DETAIL = {
    title: "At the tea shop",
    sentences: [
      {
        index: 0,
        text: "你好",
        pinyin: "nǐ hǎo",
        translation: "Hello",
        words: [],
      },
    ],
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("gives a signed-in learner the first unfinished HSK 1 text, with its share and translation", async () => {
    mocks.fetchDailyStepList.mockResolvedValue(READ_LIST);
    mocks.fetchPassages.mockResolvedValue([
      { id: "p1", knownShare: 0.96, completed: true },
      { id: "p2", knownShare: 0.5, completed: false },
    ]);
    mocks.fetchPassageDetail.mockResolvedValue(DETAIL);

    await expect(fetchRunPassage(true)).resolves.toEqual({
      title: "At the tea shop",
      knownShare: 0.5,
      translation: "Hello",
      sentence: { index: 0, text: "你好", pinyin: "nǐ hǎo", words: [] },
    });
    expect(mocks.fetchPassages).toHaveBeenCalledWith(1);
    expect(mocks.fetchPassageDetail).toHaveBeenCalledWith("p2");
  });

  it("gives no text when the step list has no read step, without reading the library", async () => {
    mocks.fetchDailyStepList.mockResolvedValue({ ...READ_LIST, steps: [] });

    await expect(fetchRunPassage(true)).resolves.toBeNull();
    expect(mocks.fetchPassages).not.toHaveBeenCalled();
  });

  it("gives no text when every HSK 1 text is finished", async () => {
    mocks.fetchDailyStepList.mockResolvedValue(READ_LIST);
    mocks.fetchPassages.mockResolvedValue([{ id: "p1", knownShare: 0.9, completed: true }]);

    await expect(fetchRunPassage(true)).resolves.toBeNull();
    expect(mocks.fetchPassageDetail).not.toHaveBeenCalled();
  });

  it("gives a guest the current sample: the first library passage, with no share", async () => {
    mocks.fetchPassages.mockResolvedValue([{ id: "p1", knownShare: null, completed: false }]);
    mocks.fetchPassageDetail.mockResolvedValue({
      ...DETAIL,
      sentences: [{ index: 0, text: "你好", pinyin: "nǐ hǎo", translation: null, words: [] }],
    });

    await expect(fetchRunPassage(false)).resolves.toEqual({
      title: "At the tea shop",
      knownShare: null,
      translation: null,
      sentence: { index: 0, text: "你好", pinyin: "nǐ hǎo", words: [] },
    });
    expect(mocks.fetchDailyStepList).not.toHaveBeenCalled();
    expect(mocks.fetchPassageDetail).toHaveBeenCalledWith("p1");
  });

  it("resolves null for a guest when the library is empty", async () => {
    mocks.fetchPassages.mockResolvedValue([]);

    await expect(fetchRunPassage(false)).resolves.toBeNull();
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
