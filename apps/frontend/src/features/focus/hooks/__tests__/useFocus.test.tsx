/**
 * @file features/focus/hooks/__tests__/useFocus.test.tsx
 * @description Story 51-1: the focus hook. A signed-in learner reads and saves through the service; a guest uses local
 *   storage and sends nothing; a failed save reverts; a failed load keeps everyday.
 */
import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const service = vi.hoisted(() => ({ fetchFocus: vi.fn(), putFocus: vi.fn() }));

vi.mock("../../services/focusService", () => service);

import { GUEST_FOCUS_KEY } from "../../services/guestFocusStorage";
import { useFocus } from "../useFocus";

describe("useFocus", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it("a signed-in learner loads the stored focus from the service", async () => {
    service.fetchFocus.mockResolvedValue("hsk");
    const { result } = renderHook(() => useFocus(false));
    expect(result.current.isLoading).toBe(true);
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.focus).toBe("hsk");
    expect(result.current.loadFailed).toBe(false);
  });

  it("a failed load keeps everyday and sets loadFailed", async () => {
    service.fetchFocus.mockRejectedValue(new Error("network"));
    const { result } = renderHook(() => useFocus(false));
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.focus).toBe("everyday");
    expect(result.current.loadFailed).toBe(true);
  });

  it("a signed-in learner's change is saved through the service", async () => {
    service.fetchFocus.mockResolvedValue("everyday");
    service.putFocus.mockResolvedValue("hsk");
    const { result } = renderHook(() => useFocus(false));
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    await act(async () => {
      await result.current.setFocus("hsk");
    });
    expect(service.putFocus).toHaveBeenCalledWith("hsk");
    expect(result.current.focus).toBe("hsk");
    expect(result.current.saveFailed).toBe(false);
  });

  it("a failed save reverts to the previous focus and sets saveFailed", async () => {
    service.fetchFocus.mockResolvedValue("everyday");
    service.putFocus.mockRejectedValue(new Error("network"));
    const { result } = renderHook(() => useFocus(false));
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    await act(async () => {
      await result.current.setFocus("hsk");
    });
    expect(result.current.focus).toBe("everyday");
    expect(result.current.saveFailed).toBe(true);
  });

  it("setFocus is ignored while the stored value is still loading", async () => {
    service.fetchFocus.mockReturnValue(new Promise(() => {}));
    const { result } = renderHook(() => useFocus(false));
    await act(async () => {
      await result.current.setFocus("hsk");
    });
    expect(service.putFocus).not.toHaveBeenCalled();
    expect(result.current.focus).toBe("everyday");
  });

  it("a guest reads local storage and sends no request", async () => {
    localStorage.setItem(GUEST_FOCUS_KEY, "hsk");
    const { result } = renderHook(() => useFocus(true));
    expect(result.current.focus).toBe("hsk");
    expect(result.current.isLoading).toBe(false);
    expect(service.fetchFocus).not.toHaveBeenCalled();
  });

  it("a guest with nothing stored, or an unknown value, reads as everyday", () => {
    const { result } = renderHook(() => useFocus(true));
    expect(result.current.focus).toBe("everyday");
    localStorage.setItem(GUEST_FOCUS_KEY, "mock");
    const second = renderHook(() => useFocus(true));
    expect(second.result.current.focus).toBe("everyday");
  });

  it("a guest's change is written to local storage and never sent", async () => {
    const { result } = renderHook(() => useFocus(true));
    await act(async () => {
      await result.current.setFocus("hsk");
    });
    expect(result.current.focus).toBe("hsk");
    expect(localStorage.getItem(GUEST_FOCUS_KEY)).toBe("hsk");
    expect(service.putFocus).not.toHaveBeenCalled();
    expect(result.current.saveFailed).toBe(false);
  });
});
