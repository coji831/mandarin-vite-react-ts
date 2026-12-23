/**
 * @file hooks/__tests__/usePivotStatus.test.tsx
 * @description Tests for the reader pivot hook (Epic 40 / Story 40-6). Covers the one-time
 * preview, confirm (acknowledge then refresh), dismissal kept out of the server, and the
 * loading, error and guest states all reading as pre-pivot.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor, act } from "@testing-library/react";
import { usePivotStatus } from "../usePivotStatus";
import type { PivotStatusResponse } from "../../types/api";

const mockFetch = vi.fn();
const mockAcknowledge = vi.fn();

vi.mock("../../services/pivotStatusService", () => ({
  fetchPivotStatus: () => mockFetch(),
  acknowledgePivotPreview: () => mockAcknowledge(),
  getLastKnownPivotStatus: () => null,
}));

const base: PivotStatusResponse = {
  pivoted: false,
  eligible: false,
  acknowledged: false,
  track: "fast_casual",
  masteredSpoken: 10,
  threshold: 300,
  readiness: { dependencyRatio: null, homophoneClusters: 0 },
};

const eligibleUnacknowledged: PivotStatusResponse = {
  ...base,
  eligible: true,
  masteredSpoken: 300,
};

const pivoted: PivotStatusResponse = {
  ...eligibleUnacknowledged,
  acknowledged: true,
  pivoted: true,
};

describe("usePivotStatus", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("does not ask the server for a guest (disabled): pre-pivot, no preview", () => {
    const { result } = renderHook(() => usePivotStatus(false));

    expect(result.current.state).toBe("idle");
    expect(result.current.pivoted).toBe(false);
    expect(result.current.needsPreview).toBe(false);
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("is loading while the status is in flight: pre-pivot, no preview", () => {
    mockFetch.mockReturnValue(new Promise(() => {}));

    const { result } = renderHook(() => usePivotStatus(true));

    expect(result.current.state).toBe("loading");
    expect(result.current.pivoted).toBe(false);
    expect(result.current.needsPreview).toBe(false);
  });

  it("shows the preview once when eligible and not acknowledged", async () => {
    mockFetch.mockResolvedValue(eligibleUnacknowledged);

    const { result } = renderHook(() => usePivotStatus(true));

    await waitFor(() => expect(result.current.state).toBe("ready"));
    expect(result.current.needsPreview).toBe(true);
    expect(result.current.pivoted).toBe(false);
  });

  it("offers no preview when not eligible", async () => {
    mockFetch.mockResolvedValue(base);

    const { result } = renderHook(() => usePivotStatus(true));

    await waitFor(() => expect(result.current.state).toBe("ready"));
    expect(result.current.needsPreview).toBe(false);
    expect(result.current.pivoted).toBe(false);
  });

  it("a 200 empty body from the flag-off route is the pre-pivot not-eligible state, not an error (Epic 48 contract change)", async () => {
    const flagOffBody: PivotStatusResponse = {
      pivoted: false,
      eligible: false,
      acknowledged: false,
      track: null,
      masteredSpoken: 0,
      threshold: 300,
      readiness: { dependencyRatio: null, homophoneClusters: 0 },
    };
    mockFetch.mockResolvedValue(flagOffBody);

    const { result } = renderHook(() => usePivotStatus(true));

    await waitFor(() => expect(result.current.state).toBe("ready"));
    expect(result.current.status).toEqual(flagOffBody);
    expect(result.current.pivoted).toBe(false);
    expect(result.current.needsPreview).toBe(false);
    expect(result.current.acknowledgeFailed).toBe(false);
    expect(result.current.lastKnown).toBeNull();
  });

  it("reports pivoted only from the server and hides the preview once acknowledged", async () => {
    mockFetch.mockResolvedValue(pivoted);

    const { result } = renderHook(() => usePivotStatus(true));

    await waitFor(() => expect(result.current.state).toBe("ready"));
    expect(result.current.pivoted).toBe(true);
    expect(result.current.needsPreview).toBe(false);
  });

  it("confirm acknowledges, then refreshes the status and returns true", async () => {
    mockFetch.mockResolvedValueOnce(eligibleUnacknowledged).mockResolvedValueOnce(pivoted);
    mockAcknowledge.mockResolvedValue(undefined);

    const { result } = renderHook(() => usePivotStatus(true));
    await waitFor(() => expect(result.current.needsPreview).toBe(true));

    let ok = false;
    await act(async () => {
      ok = await result.current.acknowledge();
    });

    expect(ok).toBe(true);
    expect(mockAcknowledge).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(result.current.pivoted).toBe(true));
    expect(mockFetch).toHaveBeenCalledTimes(2);
    expect(result.current.needsPreview).toBe(false);
  });

  it("a failed acknowledgment keeps the reader pre-pivot and keeps the status (not a status error)", async () => {
    mockFetch.mockResolvedValue(eligibleUnacknowledged);
    mockAcknowledge.mockRejectedValue(new Error("network"));

    const { result } = renderHook(() => usePivotStatus(true));
    await waitFor(() => expect(result.current.needsPreview).toBe(true));

    let ok = true;
    await act(async () => {
      ok = await result.current.acknowledge();
    });

    expect(ok).toBe(false);
    expect(result.current.acknowledgeFailed).toBe(true);
    expect(result.current.state).toBe("ready");
    expect(result.current.status).toEqual(eligibleUnacknowledged);
    expect(result.current.pivoted).toBe(false);
    expect(result.current.acknowledging).toBe(false);
  });

  it("retrying the acknowledgment re-sends it and clears the failure on success", async () => {
    mockFetch.mockResolvedValueOnce(eligibleUnacknowledged).mockResolvedValueOnce(pivoted);
    mockAcknowledge.mockRejectedValueOnce(new Error("network")).mockResolvedValueOnce(undefined);

    const { result } = renderHook(() => usePivotStatus(true));
    await waitFor(() => expect(result.current.needsPreview).toBe(true));

    await act(async () => {
      await result.current.acknowledge();
    });
    expect(result.current.acknowledgeFailed).toBe(true);

    let ok = false;
    await act(async () => {
      ok = await result.current.acknowledge();
    });

    expect(ok).toBe(true);
    expect(mockAcknowledge).toHaveBeenCalledTimes(2);
    expect(result.current.acknowledgeFailed).toBe(false);
    await waitFor(() => expect(result.current.pivoted).toBe(true));
  });

  it("a failed status load is not an acknowledgment failure", async () => {
    mockFetch.mockRejectedValue(new Error("boom"));

    const { result } = renderHook(() => usePivotStatus(true));

    await waitFor(() => expect(result.current.state).toBe("error"));
    expect(result.current.acknowledgeFailed).toBe(false);
  });

  it("a failed status load is the error state: pre-pivot, retry asks again", async () => {
    mockFetch.mockRejectedValueOnce(new Error("boom")).mockResolvedValueOnce(pivoted);

    const { result } = renderHook(() => usePivotStatus(true));

    await waitFor(() => expect(result.current.state).toBe("error"));
    expect(result.current.pivoted).toBe(false);
    expect(result.current.needsPreview).toBe(false);

    act(() => result.current.retry());

    await waitFor(() => expect(result.current.state).toBe("ready"));
    expect(result.current.pivoted).toBe(true);
    expect(mockFetch).toHaveBeenCalledTimes(2);
  });
});
