/**
 * @file apps/backend/src/modules/review/services/__tests__/HandwritingRatingService.test.ts
 * @description Story 36-2 service tests: the handwriting write carries
 * `skillDimension: "handwriting"` and no other dimension; track/subset rejection.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  HandwritingRatingService,
  HandwritingSuppressedError,
  InvalidHandwritingSubsetError,
} from "../HandwritingRatingService.js";

const recordRating = vi.fn();
const findTrack = vi.fn();
const findCharacterSubsetFlag = vi.fn();
const findWordCharacterSubsetFlags = vi.fn();

const service = new HandwritingRatingService(
  { recordRating },
  { findTrack, findCharacterSubsetFlag, findWordCharacterSubsetFlags },
);

describe("HandwritingRatingService.rate (Story 36-2)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    findTrack.mockResolvedValue("standard_hsk");
    recordRating.mockResolvedValue({ ok: true });
  });

  it("writes only the handwriting dimension for a subset character (got_it -> good)", async () => {
    findCharacterSubsetFlag.mockResolvedValue(true);
    await service.rate("u1", {
      itemType: "character",
      itemId: "好",
      mode: "guided_trace",
      self_grade: "got_it",
    });
    expect(recordRating).toHaveBeenCalledTimes(1);
    expect(recordRating).toHaveBeenCalledWith("u1", {
      itemType: "character",
      itemId: "好",
      rating: "good",
      skillDimension: "handwriting",
    });
  });

  it("maps needs_practice to again and accepts a word whose characters are all in the subset", async () => {
    findWordCharacterSubsetFlags.mockResolvedValue([true, true]);
    await service.rate("u1", {
      itemType: "word",
      itemId: "w_1",
      mode: "clean_recall",
      self_grade: "needs_practice",
    });
    expect(recordRating).toHaveBeenCalledWith(
      "u1",
      expect.objectContaining({ rating: "again", skillDimension: "handwriting" }),
    );
  });

  it("rejects a non-subset or unknown character with InvalidHandwritingSubsetError", async () => {
    const input = {
      itemType: "character",
      itemId: "x",
      mode: "guided_trace",
      self_grade: "got_it",
    } as const;
    findCharacterSubsetFlag.mockResolvedValueOnce(false);
    await expect(service.rate("u1", input)).rejects.toBeInstanceOf(InvalidHandwritingSubsetError);
    findCharacterSubsetFlag.mockResolvedValueOnce(null);
    await expect(service.rate("u1", input)).rejects.toBeInstanceOf(InvalidHandwritingSubsetError);
    expect(recordRating).not.toHaveBeenCalled();
  });

  it("rejects a word containing a non-subset character, an empty word and an unknown word", async () => {
    const input = {
      itemType: "word",
      itemId: "w",
      mode: "guided_trace",
      self_grade: "got_it",
    } as const;
    for (const flags of [[true, false], [], null]) {
      findWordCharacterSubsetFlags.mockResolvedValueOnce(flags);
      await expect(service.rate("u1", input)).rejects.toBeInstanceOf(InvalidHandwritingSubsetError);
    }
    expect(recordRating).not.toHaveBeenCalled();
  });

  it("rejects fast_casual before any subset lookup or write", async () => {
    findTrack.mockResolvedValue("fast_casual");
    await expect(
      service.rate("u1", {
        itemType: "character",
        itemId: "好",
        mode: "guided_trace",
        self_grade: "got_it",
      }),
    ).rejects.toBeInstanceOf(HandwritingSuppressedError);
    expect(findCharacterSubsetFlag).not.toHaveBeenCalled();
    expect(recordRating).not.toHaveBeenCalled();
  });
});
