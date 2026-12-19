/**
 * @file services/__tests__/wordLookupService.test.ts
 * @description Tests for the reader word lookup and save service (Story 39-5).
 * Covers the 404-as-no-row mapping, the save call (wordId in the URL, no body, so
 * no client-sent dimension or rating), and the offline and unauthorized classifiers.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  fetchWordLookup,
  saveWord,
  recordWordReveal,
  isOfflineFailure,
  isUnauthorizedFailure,
} from "../wordLookupService";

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

  describe("saveWord", () => {
    it("POSTs to the save route keyed by wordId with no body", async () => {
      mockPost.mockResolvedValue({ data: {} });

      await saveWord("w_hao");

      expect(mockPost).toHaveBeenCalledTimes(1);
      const [url, body] = mockPost.mock.calls[0] as [string, unknown];
      expect(url).toBe("/v1/readers/words/w_hao/save");
      expect(body).toBeUndefined();
    });

    it("sends no dimension and no rating: the server derives both", async () => {
      mockPost.mockResolvedValue({ data: {} });

      await saveWord("w_hao");

      const serialised = JSON.stringify(mockPost.mock.calls[0]);
      expect(serialised).not.toContain("skillDimension");
      expect(serialised).not.toContain("rating");
    });
  });

  describe("recordWordReveal (Epic 40 / Story 40-4)", () => {
    it("POSTs the reveal route keyed by wordId with the reader surface", async () => {
      mockPost.mockResolvedValue({ status: 204, data: "" });

      await recordWordReveal("w_hao");

      expect(mockPost).toHaveBeenCalledWith(
        "/v1/readers/words/w_hao/reveal",
        { surface: "reader" },
        expect.any(Object),
      );
    });

    it("resolves when the write fails: a failed log never blocks the reveal", async () => {
      mockPost.mockRejectedValue({ response: { status: 500 } });

      await expect(recordWordReveal("w_hao")).resolves.toBeUndefined();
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

  describe("isUnauthorizedFailure", () => {
    it("is true for a 401 response", () => {
      expect(isUnauthorizedFailure({ response: { status: 401 } })).toBe(true);
    });

    it("is false for a 400 or 404 response", () => {
      expect(isUnauthorizedFailure({ response: { status: 400 } })).toBe(false);
      expect(isUnauthorizedFailure({ response: { status: 404 } })).toBe(false);
    });
  });
});
