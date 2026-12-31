// @vitest-environment node
/**
 * @file services/__tests__/pivotStatusService.test.ts
 * @description Tests for the reader pivot service (Epic 40 / Story 40-6): the status GET
 * unwraps the envelope, and the acknowledgment POST sends no body.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  fetchPivotStatus,
  acknowledgePivotPreview,
  getLastKnownPivotStatus,
  resetLastKnownPivotStatus,
} from "../pivotStatusService";

const mockGet = vi.fn();
const mockPost = vi.fn();

vi.mock("shared/api", () => ({
  apiClient: {
    get: (...args: unknown[]) => mockGet(...args),
    post: (...args: unknown[]) => mockPost(...args),
  },
}));

const STATUS = {
  pivoted: true,
  eligible: true,
  acknowledged: true,
  track: "fast_casual",
  masteredSpoken: 300,
  threshold: 300,
  readiness: { dependencyRatio: null, homophoneClusters: 0 },
};

describe("pivotStatusService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetLastKnownPivotStatus();
  });

  describe("last known status (offline readiness, Story 40-7)", () => {
    it("is empty until a status has loaded in this session", () => {
      expect(getLastKnownPivotStatus()).toBeNull();
    });

    it("keeps the last successfully loaded status", async () => {
      mockGet.mockResolvedValueOnce({ data: { data: STATUS } });
      await fetchPivotStatus();

      expect(getLastKnownPivotStatus()).toEqual(STATUS);
    });

    it("is not replaced by a failed request", async () => {
      mockGet.mockResolvedValueOnce({ data: { data: STATUS } });
      await fetchPivotStatus();
      mockGet.mockRejectedValueOnce({ response: { status: 500 } });
      await expect(fetchPivotStatus()).rejects.toBeDefined();

      expect(getLastKnownPivotStatus()).toEqual(STATUS);
    });
  });

  describe("fetchPivotStatus", () => {
    it("GETs the pivot-status route and unwraps the data envelope", async () => {
      mockGet.mockResolvedValue({ data: { data: STATUS } });

      const result = await fetchPivotStatus();

      expect(mockGet).toHaveBeenCalledWith("/v1/progression/pivot-status", expect.any(Object));
      expect(result).toEqual(STATUS);
    });

    it("accepts an unwrapped body too", async () => {
      mockGet.mockResolvedValue({ data: STATUS });

      await expect(fetchPivotStatus()).resolves.toEqual(STATUS);
    });

    it("returns the flag-off 200 empty body as the pre-pivot status, not as an error", async () => {
      const flagOffBody = {
        pivoted: false,
        eligible: false,
        acknowledged: false,
        track: null,
        masteredSpoken: 0,
        threshold: 300,
        readiness: { dependencyRatio: null, homophoneClusters: 0 },
      };
      mockGet.mockResolvedValue({ data: { data: flagOffBody } });

      await expect(fetchPivotStatus()).resolves.toEqual(flagOffBody);
    });

    it("rethrows a failure so the hook can show its error state", async () => {
      const failure = { response: { status: 500 } };
      mockGet.mockRejectedValue(failure);

      await expect(fetchPivotStatus()).rejects.toBe(failure);
    });
  });

  describe("acknowledgePivotPreview", () => {
    it("POSTs to the acknowledge route with no body", async () => {
      mockPost.mockResolvedValue({ status: 204, data: "" });

      await acknowledgePivotPreview();

      expect(mockPost).toHaveBeenCalledTimes(1);
      const [url, body] = mockPost.mock.calls[0] as [string, unknown];
      expect(url).toBe("/v1/progression/pivot-preview/acknowledge");
      expect(body).toBeUndefined();
    });

    it("rethrows a failure so the caller can keep the reader pre-pivot", async () => {
      const failure = { response: { status: 500 } };
      mockPost.mockRejectedValue(failure);

      await expect(acknowledgePivotPreview()).rejects.toBe(failure);
    });
  });
});
