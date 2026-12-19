/**
 * @file services/__tests__/imeDrillService.test.ts
 * @description Tests for the IME drill service (Epic 40 / Story 40-7): the homophones GET
 * encodes the glyph and unwraps the envelope; the verify POST sends `{ itemId, candidate }`.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { fetchCharacterHomophones, verifyTypingCandidate } from "../imeDrillService";

const mockGet = vi.fn();
const mockPost = vi.fn();

vi.mock("shared/api", () => ({
  apiClient: {
    get: (...args: unknown[]) => mockGet(...args),
    post: (...args: unknown[]) => mockPost(...args),
  },
}));

const HOMOPHONES = {
  glyph: "是",
  readings: [
    {
      pinyin: "shi",
      tone: 4,
      homophones: [{ glyph: "事", pinyin: "shi", tone: 4, meaning: null }],
    },
  ],
};

describe("imeDrillService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("fetchCharacterHomophones", () => {
    it("GETs the homophones route with the glyph encoded and unwraps the envelope", async () => {
      mockGet.mockResolvedValue({ data: { data: HOMOPHONES } });

      const result = await fetchCharacterHomophones("是");

      expect(mockGet).toHaveBeenCalledWith(
        `/v1/characters/${encodeURIComponent("是")}/homophones`,
        expect.any(Object),
      );
      expect(result).toEqual(HOMOPHONES);
    });

    it("accepts an unwrapped body too", async () => {
      mockGet.mockResolvedValue({ data: HOMOPHONES });

      await expect(fetchCharacterHomophones("是")).resolves.toEqual(HOMOPHONES);
    });
  });

  describe("verifyTypingCandidate", () => {
    it("POSTs { itemId, candidate } to the verify route and returns is_correct", async () => {
      mockPost.mockResolvedValue({ data: { is_correct: true } });

      const result = await verifyTypingCandidate("是", "是");

      expect(mockPost).toHaveBeenCalledWith(
        "/v1/study/typing/verify",
        { itemId: "是", candidate: "是" },
        expect.any(Object),
      );
      expect(result).toEqual({ is_correct: true });
    });

    it("rethrows a failure so the drill can show its check error", async () => {
      const failure = { response: { status: 500 } };
      mockPost.mockRejectedValue(failure);

      await expect(verifyTypingCandidate("是", "事")).rejects.toBe(failure);
    });
  });
});
