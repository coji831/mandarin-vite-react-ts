// @vitest-environment node
/**
 * madeForYouService.test.ts — Epic 44 / Story 44-07 (carry-forward item 12). `generateMadeForYou` posts to the
 * assistantGenerateContent route and unwraps `response.data.data`; `readGenerateRefusal` reads the refusal status,
 * the `{code, message}` body and the normalized code from a failed call, and never throws on an unexpected shape.
 * The HTTP client is faked at the `apiClient` boundary.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { ROUTE_PATTERNS } from "@mandarin/shared-constants";
import type { GenerateContentRequest } from "@mandarin/shared-types";
import { generateMadeForYou, readGenerateRefusal } from "../madeForYouService";

const mockPost = vi.fn();

vi.mock("shared/api", () => ({
  apiClient: {
    post: (...args: unknown[]) => mockPost(...args),
  },
}));

const REQUEST: GenerateContentRequest = { kind: "made_for_you", targetCount: 5 };

const SUCCESS_DATA = {
  content: {
    contentId: "lesson-1",
    sanitized: true,
    items: [{ kind: "word", contentId: "w-1", text: "学习 (xuéxí) to study" }],
  },
  quotaRemaining: 3,
  resetAt: "2026-12-22T00:00:00.000Z",
};

describe("madeForYouService", () => {
  beforeEach(() => {
    mockPost.mockReset();
  });

  describe("generateMadeForYou", () => {
    it("posts the request to the generate route and returns the parsed response data", async () => {
      mockPost.mockResolvedValue({ data: { success: true, data: SUCCESS_DATA } });
      const result = await generateMadeForYou(REQUEST);
      expect(mockPost).toHaveBeenCalledWith(ROUTE_PATTERNS.assistantGenerateContent, REQUEST);
      expect(result).toEqual(SUCCESS_DATA);
    });

    it("returns a null quotaRemaining unchanged when the limit is a token budget", async () => {
      mockPost.mockResolvedValue({
        data: { success: true, data: { ...SUCCESS_DATA, quotaRemaining: null } },
      });
      const result = await generateMadeForYou({ ...REQUEST, focus: "grammar" });
      expect(mockPost).toHaveBeenCalledWith(ROUTE_PATTERNS.assistantGenerateContent, {
        ...REQUEST,
        focus: "grammar",
      });
      expect(result.quotaRemaining).toBeNull();
    });

    it("rejects with the same error when the client rejects, so the hook can read the refusal", async () => {
      const failure = Object.assign(new Error("refused"), {
        status: 409,
        code: "STUDIED_SET_EMPTY",
      });
      mockPost.mockRejectedValue(failure);
      await expect(generateMadeForYou(REQUEST)).rejects.toBe(failure);
    });
  });

  describe("readGenerateRefusal", () => {
    it("reads the 409 STUDIED_SET_EMPTY status, code and message from the response body", () => {
      const error = Object.assign(new Error("empty"), {
        status: 409,
        originalError: {
          response: { data: { code: "STUDIED_SET_EMPTY", message: "Study a few words first." } },
        },
      });
      expect(readGenerateRefusal(error)).toEqual({
        status: 409,
        code: "STUDIED_SET_EMPTY",
        message: "Study a few words first.",
      });
    });

    it("reads the 429 QUOTA_EXHAUSTED refusal into its reason", () => {
      const error = Object.assign(new Error("quota"), {
        status: 429,
        originalError: {
          response: { data: { code: "QUOTA_EXHAUSTED", message: "Quota is used up for today." } },
        },
      });
      expect(readGenerateRefusal(error)).toEqual({
        status: 429,
        code: "QUOTA_EXHAUSTED",
        message: "Quota is used up for today.",
      });
    });

    it("prefers the body code over the normalized code", () => {
      const error = {
        status: 422,
        code: "NORMALIZED",
        originalError: { response: { data: { code: "CONTENT_REJECTED", message: "rejected" } } },
      };
      expect(readGenerateRefusal(error).code).toBe("CONTENT_REJECTED");
    });

    it("falls back to the normalized code when the body carries none", () => {
      const error = { status: 503, code: "GATEWAY_DOWN", originalError: undefined };
      expect(readGenerateRefusal(error)).toEqual({
        status: 503,
        code: "GATEWAY_DOWN",
        message: null,
      });
    });

    it("returns nulls for a gateway failure with no body and no code", () => {
      const error = Object.assign(new Error("bad gateway"), { status: 503 });
      expect(readGenerateRefusal(error)).toEqual({ status: 503, code: null, message: null });
    });

    it("keeps the normalized code when the body is a string rather than an object", () => {
      const error = {
        status: 500,
        code: "UPSTREAM",
        originalError: { response: { data: "<html>502</html>" } },
      };
      expect(readGenerateRefusal(error)).toEqual({ status: 500, code: "UPSTREAM", message: null });
    });

    it("ignores non-string code and message fields in the body", () => {
      const error = {
        status: 429,
        originalError: { response: { data: { code: 42, message: { text: "x" } } } },
      };
      expect(readGenerateRefusal(error)).toEqual({ status: 429, code: null, message: null });
    });

    it("returns nulls when the response is missing from the original error", () => {
      const error = { status: 409, originalError: { request: {} } };
      expect(readGenerateRefusal(error)).toEqual({ status: 409, code: null, message: null });
    });

    it("returns a null status when the status is not a number", () => {
      const error = { status: "409", code: "STUDIED_SET_EMPTY" };
      expect(readGenerateRefusal(error).status).toBeNull();
    });

    it.each([null, undefined, "boom", 500, true])(
      "returns all nulls for a non-object error (%s) without throwing",
      (error) => {
        expect(readGenerateRefusal(error)).toEqual({ status: null, code: null, message: null });
      },
    );
  });
});
