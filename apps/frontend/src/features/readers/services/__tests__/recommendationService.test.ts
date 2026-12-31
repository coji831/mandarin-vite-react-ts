// @vitest-environment node
/**
 * @file services/__tests__/recommendationService.test.ts
 * @description Tests for the Browse "Next to read" service (Epic 39 / Story 39-7).
 * Covers the GET route and the envelope unwrap the strip depends on.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { ROUTE_PATTERNS } from "@mandarin/shared-constants";
import { fetchRecommendations } from "../recommendationService";

const mockGet = vi.fn();

vi.mock("shared/api", () => ({
  apiClient: {
    get: (...args: unknown[]) => mockGet(...args),
  },
}));

describe("recommendationService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("GETs the recommendations route and unwraps the data envelope", async () => {
    const items = [{ passageId: "p1", reason: "Uses 3 words you have studied" }];
    mockGet.mockResolvedValue({ data: { data: items } });

    const result = await fetchRecommendations();

    expect(mockGet).toHaveBeenCalledWith(
      ROUTE_PATTERNS.readersRecommendations,
      expect.objectContaining({ timeout: expect.any(Number) }),
    );
    expect(result).toEqual(items);
  });

  it("returns an empty list when the server sends one", async () => {
    mockGet.mockResolvedValue({ data: { data: [] } });

    await expect(fetchRecommendations()).resolves.toEqual([]);
  });

  it("rethrows a failed request so the strip can hide itself", async () => {
    mockGet.mockRejectedValue(new Error("network down"));

    await expect(fetchRecommendations()).rejects.toThrow("network down");
  });
});
