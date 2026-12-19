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
const findCharacterForHandwriting = vi.fn();
const findWordForHandwriting = vi.fn();

const service = new HandwritingRatingService(
  { recordRating },
  { findTrack, findCharacterForHandwriting, findWordForHandwriting },
);

describe("HandwritingRatingService.rate (Story 36-2)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    findTrack.mockResolvedValue("standard_hsk");
    recordRating.mockResolvedValue({ ok: true });
  });

  it("writes only the handwriting dimension for a subset character (got_it -> good)", async () => {
    findCharacterForHandwriting.mockResolvedValue({ id: "ch_1001", isHskHandwritingSubset: true });
    await service.rate("u1", {
      itemType: "character",
      itemId: "好",
      mode: "guided_trace",
      self_grade: "got_it",
    });
    expect(recordRating).toHaveBeenCalledTimes(1);
    expect(recordRating).toHaveBeenCalledWith("u1", {
      itemType: "character",
      itemId: "ch_1001",
      rating: "good",
      skillDimension: "handwriting",
    });
  });

  it("maps needs_practice to again and accepts a word whose characters are all in the subset", async () => {
    findWordForHandwriting.mockResolvedValue({ id: "w_1", characterFlags: [true, true] });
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
    findCharacterForHandwriting.mockResolvedValueOnce({
      id: "ch_x",
      isHskHandwritingSubset: false,
    });
    await expect(service.rate("u1", input)).rejects.toBeInstanceOf(InvalidHandwritingSubsetError);
    findCharacterForHandwriting.mockResolvedValueOnce(null);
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
    for (const characterFlags of [[true, false], [], null]) {
      findWordForHandwriting.mockResolvedValueOnce(
        characterFlags === null ? null : { id: "w", characterFlags },
      );
      await expect(service.rate("u1", input)).rejects.toBeInstanceOf(InvalidHandwritingSubsetError);
    }
    expect(recordRating).not.toHaveBeenCalled();
  });

  it("passes the same canonical character id whether addressed by glyph or by id", async () => {
    findCharacterForHandwriting.mockResolvedValue({ id: "ch_1001", isHskHandwritingSubset: true });
    for (const itemId of ["好", "ch_1001"]) {
      await service.rate("u1", {
        itemType: "character",
        itemId,
        mode: "guided_trace",
        self_grade: "got_it",
      });
    }
    expect(recordRating).toHaveBeenCalledTimes(2);
    expect(recordRating.mock.calls[0][1].itemId).toBe("ch_1001");
    expect(recordRating.mock.calls[1][1].itemId).toBe("ch_1001");
  });

  it("passes the same canonical word id whether addressed by simplified or by id", async () => {
    findWordForHandwriting.mockResolvedValue({ id: "w_1", characterFlags: [true, true] });
    for (const itemId of ["你好", "w_1"]) {
      await service.rate("u1", {
        itemType: "word",
        itemId,
        mode: "clean_recall",
        self_grade: "got_it",
      });
    }
    expect(recordRating.mock.calls[0][1].itemId).toBe("w_1");
    expect(recordRating.mock.calls[1][1].itemId).toBe("w_1");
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
    expect(findCharacterForHandwriting).not.toHaveBeenCalled();
    expect(recordRating).not.toHaveBeenCalled();
  });
});
