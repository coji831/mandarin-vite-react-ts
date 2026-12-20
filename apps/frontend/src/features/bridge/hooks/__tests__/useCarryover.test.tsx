/**
 * @file hooks/__tests__/useCarryover.test.tsx
 * @description Hook tests for the carryover state machine (Epic 41 / Story 41-7): loading, ready,
 * guest, the stated error reason, and retry from the error state. HTTP is mocked at the service
 * boundary.
 */
import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CARRYOVER_ERROR_REASON } from "../../constants";
import { fetchCarryover } from "../../services";
import { useCarryover } from "../useCarryover";

vi.mock("../../services", () => ({ fetchCarryover: vi.fn() }));

const fetchMock = vi.mocked(fetchCarryover);

const SUMMARY = {
  carriedAudioCount: 3,
  carriedRecognitionCount: 2,
  residualByTier: {
    tier_1_recognition: 1,
    tier_2_handwriting: 0,
    tier_3_grammar: 4,
    tier_4_unseen_hsk: 7,
  },
};

beforeEach(() => {
  fetchMock.mockReset();
});

describe("useCarryover", () => {
  it("starts in loading, then resolves to ready with the summary", async () => {
    fetchMock.mockResolvedValue(SUMMARY);
    const { result } = renderHook(() => useCarryover());

    expect(result.current.status).toBe("loading");
    await waitFor(() => expect(result.current.status).toBe("ready"));
    expect(result.current.summary).toEqual(SUMMARY);
    expect(result.current.reason).toBeNull();
  });

  it("resolves to guest when the read returns null", async () => {
    fetchMock.mockResolvedValue(null);
    const { result } = renderHook(() => useCarryover());

    await waitFor(() => expect(result.current.status).toBe("guest"));
    expect(result.current.summary).toBeNull();
  });

  it("resolves to error with the stated reason when the read fails", async () => {
    fetchMock.mockRejectedValue(new Error("network"));
    const { result } = renderHook(() => useCarryover());

    await waitFor(() => expect(result.current.status).toBe("error"));
    expect(result.current.reason).toBe(CARRYOVER_ERROR_REASON);
    expect(result.current.summary).toBeNull();
  });

  it("retry re-runs the read from the error state", async () => {
    fetchMock.mockRejectedValueOnce(new Error("network"));
    fetchMock.mockResolvedValueOnce(SUMMARY);
    const { result } = renderHook(() => useCarryover());

    await waitFor(() => expect(result.current.status).toBe("error"));
    act(() => result.current.retry());

    await waitFor(() => expect(result.current.status).toBe("ready"));
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(result.current.reason).toBeNull();
  });
});
