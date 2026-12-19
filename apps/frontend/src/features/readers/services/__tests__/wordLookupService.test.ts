/**
 * @file services/__tests__/wordLookupService.test.ts
 * @description Tests for the reader word lookup and save service (Story 39-5).
 * Covers the 404-as-no-row mapping, the save body (itemId = wordId, skillDimension
 * = saveDimension) and the offline classification.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { fetchWordLookup, saveWordToReview, isOfflineFailure } from "../wordLookupService";

const mockGet = vi.fn();
const mockPost = vi.fn();

vi.mock("shared/api", () => ({
  apiClient: {
    get: (...args: unknown[]) => mockGet(...args),
    post: (...args: unknown[]) => mockPost(...args),
  },
}));

const HAO = {
  glyph: "好",
  wordId: "w_hao",
  pinyin: "hǎo",
  toneNumbers: [3],
  gloss: "good; fine",
  saveDimension: "digital_recognition",
};

describe("wordLookupService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("fetchWordLookup", () => {
    it("GETs the lookup route and unwraps the data envelope", async () => {
      mockGet.mockResolvedValue({ data: { data: HAO } });

      const result = await fetchWordLookup("好");

      expect(mockGet).toHaveBeenCalledWith("/v1/readers/words/好", expect.any(Object));
      expect(result).toEqual(HAO);
    });

    it("resolves to null for a 404 (no word row), not an error", async () => {
      mockGet.mockRejectedValue({ response: { status: 404 } });

      await expect(fetchWordLookup("喜")).resolves.toBeNull();
    });

    it("rethrows any other failure", async () => {
      const failure = { response: { status: 500 } };
      mockGet.mockRejectedValue(failure);

      await expect(fetchWordLookup("好")).rejects.toBe(failure);
    });
  });

  describe("saveWordToReview", () => {
    it("posts to the review route with itemId = wordId and skillDimension = saveDimension", async () => {
      mockPost.mockResolvedValue({ data: {} });

      await saveWordToReview({ wordId: "w_hao", skillDimension: "digital_recognition" });

      expect(mockPost).toHaveBeenCalledWith(
        "/v1/review/result",
        {
          itemType: "word",
          itemId: "w_hao",
          rating: "again",
          skillDimension: "digital_recognition",
        },
        expect.any(Object),
      );
    });
  });

  describe("isOfflineFailure", () => {
    afterEach(() => {
      vi.unstubAllGlobals();
    });

    it("is true for a network error code", () => {
      expect(isOfflineFailure({ code: "ERR_NETWORK" })).toBe(true);
    });

    it("is true while the browser reports no connection", () => {
      vi.stubGlobal("navigator", { onLine: false });

      expect(isOfflineFailure(new Error("x"))).toBe(true);
    });

    it("is false for an ordinary server failure while online", () => {
      vi.stubGlobal("navigator", { onLine: true });

      expect(isOfflineFailure({ response: { status: 500 } })).toBe(false);
    });
  });
});
