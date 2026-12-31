// @vitest-environment node
/**
 * assistantTurnService.test.ts — Epic 43 / Story 43-07. POST /v1/assistant/turns returns 202 {turnId}
 * and the service unwraps response.data; the body is `{sessionId, message}` only.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { ROUTE_PATTERNS } from "@mandarin/shared-constants";
import { startAssistantTurn } from "../assistantTurnService";

const mockPost = vi.fn();

vi.mock("shared/api", () => ({
  apiClient: {
    post: (...args: unknown[]) => mockPost(...args),
  },
}));

describe("assistantTurnService", () => {
  beforeEach(() => {
    mockPost.mockReset();
  });

  it("posts the session and message to the turns route and returns the turnId", async () => {
    mockPost.mockResolvedValue({ data: { turnId: "0b6f7d2e-3c1a-4f5b-8e9d-112233445566" } });

    const result = await startAssistantTurn({ sessionId: "s-1", message: "hello" });

    expect(mockPost).toHaveBeenCalledWith(ROUTE_PATTERNS.assistantTurns, {
      sessionId: "s-1",
      message: "hello",
    });
    expect(result).toEqual({ turnId: "0b6f7d2e-3c1a-4f5b-8e9d-112233445566" });
  });
});
