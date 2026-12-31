// @vitest-environment node
/**
 * explainService.test.ts — Epic 42 / Story 42-7. The explain POST uses the assistantExplain route
 * and the feedback POST uses the assistantFeedback route; both unwrap response.data.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { ROUTE_PATTERNS } from "@mandarin/shared-constants";
import { fetchExplain, submitExplainFeedback } from "../explainService";

const mockPost = vi.fn();

vi.mock("shared/api", () => ({
  apiClient: {
    post: (...args: unknown[]) => mockPost(...args),
  },
}));

describe("explainService", () => {
  beforeEach(() => {
    mockPost.mockReset();
  });

  it("posts the subject to the explain route and returns the body", async () => {
    mockPost.mockResolvedValue({ data: { status: "ok", body: "we" } });
    const result = await fetchExplain({ contentId: "我们", kind: "word", level: 1 });
    expect(mockPost).toHaveBeenCalledWith(ROUTE_PATTERNS.assistantExplain, {
      contentId: "我们",
      kind: "word",
      level: 1,
    });
    expect(result).toEqual({ status: "ok", body: "we" });
  });

  it("posts the feedback to the feedback route and returns accepted", async () => {
    mockPost.mockResolvedValue({ data: { accepted: true } });
    const result = await submitExplainFeedback({ explainId: "exp-1", note: "wrong" });
    expect(mockPost).toHaveBeenCalledWith(ROUTE_PATTERNS.assistantFeedback, {
      explainId: "exp-1",
      note: "wrong",
    });
    expect(result).toEqual({ accepted: true });
  });
});
