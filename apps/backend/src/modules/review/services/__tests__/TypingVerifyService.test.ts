/**
 * @file apps/backend/src/modules/review/services/__tests__/TypingVerifyService.test.ts
 * @description Epic 40 / Story 40-3 service tests: a correct candidate returns
 * `is_correct: true` and writes `good`; a wrong candidate returns `false` and
 * writes `again`, both on `digital_recognition`; an unknown item and a failed
 * write leave no SRS write behind.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { TypingItemNotFoundError, TypingVerifyService } from "../TypingVerifyService.js";

const recordRating = vi.fn();
const findCharacterForTyping = vi.fn();

const service = new TypingVerifyService({ recordRating }, { findCharacterForTyping });

describe("TypingVerifyService.verify (Story 40-3)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    findCharacterForTyping.mockResolvedValue({ id: "ch_1001", glyph: "好" });
    recordRating.mockResolvedValue({ nextReview: new Date(), intervalDays: 1, studyCount: 1 });
  });

  it("returns is_correct true and writes good on digital_recognition for the correct candidate", async () => {
    const result = await service.verify("u1", { itemId: "ch_1001", candidate: "好" });
    expect(result).toEqual({ is_correct: true });
    expect(recordRating).toHaveBeenCalledTimes(1);
    expect(recordRating).toHaveBeenCalledWith("u1", {
      itemType: "character",
      itemId: "ch_1001",
      rating: "good",
      skillDimension: "digital_recognition",
    });
  });

  it("returns is_correct false and writes again on digital_recognition for a wrong candidate", async () => {
    const result = await service.verify("u1", { itemId: "ch_1001", candidate: "中" });
    expect(result).toEqual({ is_correct: false });
    expect(recordRating).toHaveBeenCalledWith("u1", {
      itemType: "character",
      itemId: "ch_1001",
      rating: "again",
      skillDimension: "digital_recognition",
    });
  });

  it("looks the item up by the id it was given", async () => {
    await service.verify("u1", { itemId: "好", candidate: "好" });
    expect(findCharacterForTyping).toHaveBeenCalledWith("好");
  });

  it("throws TypingItemNotFoundError for an unknown item and writes nothing", async () => {
    findCharacterForTyping.mockResolvedValue(null);
    await expect(service.verify("u1", { itemId: "nope", candidate: "好" })).rejects.toBeInstanceOf(
      TypingItemNotFoundError,
    );
    expect(recordRating).not.toHaveBeenCalled();
  });

  it("propagates a failed SRS write, so no is_correct is returned", async () => {
    recordRating.mockRejectedValue(new Error("db down"));
    await expect(service.verify("u1", { itemId: "ch_1001", candidate: "中" })).rejects.toThrow(
      "db down",
    );
    expect(recordRating).toHaveBeenCalledTimes(1);
  });
});
