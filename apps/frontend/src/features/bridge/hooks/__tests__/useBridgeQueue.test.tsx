/**
 * @file hooks/__tests__/useBridgeQueue.test.tsx
 * @description Hook tests for the gap queue (Epic 41 / Story 41-8 AC7): loading to ready, guest,
 * the stated error and retry, a successful complete, and a 409 `BRIDGE_TIER_LOCKED` that marks the
 * row locked instead of erroring. HTTP is mocked at the service boundary; the real
 * `isBridgeTierLocked` classifies the rejection.
 */
import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { QUEUE_ERROR_REASON } from "../../constants";
import { completeBridgeItem, fetchBridgeQueue } from "../../services";
import { useBridgeQueue } from "../useBridgeQueue";

vi.mock("../../services", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../services")>()),
  fetchBridgeQueue: vi.fn(),
  completeBridgeItem: vi.fn(),
}));

const fetchMock = vi.mocked(fetchBridgeQueue);
const completeMock = vi.mocked(completeBridgeItem);

const QUEUE = {
  dailyBridgeCap: 10,
  items: [
    {
      bridgeItemId: "b-1",
      tier: "tier_1_recognition" as const,
      unlockStatus: "active" as const,
      languageItemId: "li-1",
      grammarPatternId: null,
      scheduledDayOffset: 0,
    },
    {
      bridgeItemId: "b-2",
      tier: "tier_2_handwriting" as const,
      unlockStatus: "locked_pending_recognition" as const,
      languageItemId: "li-2",
      grammarPatternId: null,
      scheduledDayOffset: 1,
    },
  ],
};

function lockedRejection() {
  return {
    status: 409,
    code: "ERR_BAD_REQUEST",
    message: "Failed to complete bridge item",
    originalError: { response: { data: { code: "BRIDGE_TIER_LOCKED" } } },
  };
}

beforeEach(() => {
  fetchMock.mockReset();
  completeMock.mockReset();
});

describe("useBridgeQueue", () => {
  it("starts loading, then exposes the rows and the cap", async () => {
    fetchMock.mockResolvedValue(QUEUE);
    const { result } = renderHook(() => useBridgeQueue());

    expect(result.current.status).toBe("loading");
    await waitFor(() => expect(result.current.status).toBe("ready"));
    expect(result.current.dailyBridgeCap).toBe(10);
    expect(result.current.rows).toHaveLength(2);
    expect(result.current.rows[1].isLocked).toBe(true);
    expect(result.current.rows[0].isLocked).toBe(false);
  });

  it("maps a guest (null queue) to the guest status with no rows", async () => {
    fetchMock.mockResolvedValue(null);
    const { result } = renderHook(() => useBridgeQueue());

    await waitFor(() => expect(result.current.status).toBe("guest"));
    expect(result.current.rows).toEqual([]);
  });

  it("maps a failed read to error with the stated reason, and retry re-reads", async () => {
    fetchMock.mockRejectedValueOnce(new Error("down"));
    const { result } = renderHook(() => useBridgeQueue());

    await waitFor(() => expect(result.current.status).toBe("error"));
    expect(result.current.reason).toBe(QUEUE_ERROR_REASON);

    fetchMock.mockResolvedValueOnce(QUEUE);
    act(() => result.current.retry());
    await waitFor(() => expect(result.current.status).toBe("ready"));
  });

  it("marks the row completed after a successful complete", async () => {
    fetchMock.mockResolvedValue(QUEUE);
    completeMock.mockResolvedValue({ ...QUEUE.items[0], unlockStatus: "completed" });
    const { result } = renderHook(() => useBridgeQueue());
    await waitFor(() => expect(result.current.status).toBe("ready"));

    await act(async () => result.current.complete("b-1"));

    expect(completeMock).toHaveBeenCalledWith("b-1");
    expect(result.current.rows[0].completeStatus).toBe("completed");
    expect(result.current.rows[0].item.unlockStatus).toBe("completed");
  });

  it("marks a Tier 2 row locked on 409 BRIDGE_TIER_LOCKED, without an error status", async () => {
    fetchMock.mockResolvedValue(QUEUE);
    completeMock.mockRejectedValue(lockedRejection());
    const { result } = renderHook(() => useBridgeQueue());
    await waitFor(() => expect(result.current.status).toBe("ready"));

    await act(async () => result.current.complete("b-2"));

    expect(result.current.status).toBe("ready");
    expect(result.current.rows[1].completeStatus).toBe("locked");
    expect(result.current.rows[1].isLocked).toBe(true);
  });

  it("marks the row failed (not locked) for any other completion failure", async () => {
    fetchMock.mockResolvedValue(QUEUE);
    completeMock.mockRejectedValue({ status: 500, originalError: {} });
    const { result } = renderHook(() => useBridgeQueue());
    await waitFor(() => expect(result.current.status).toBe("ready"));

    await act(async () => result.current.complete("b-1"));

    expect(result.current.rows[0].completeStatus).toBe("failed");
    expect(result.current.rows[0].isLocked).toBe(false);
  });
});
