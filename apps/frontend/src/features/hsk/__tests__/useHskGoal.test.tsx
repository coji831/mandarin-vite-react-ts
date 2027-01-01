/**
 * useHskGoal.test.tsx — Epic 55 / Stories 55-8, 55-9. A guest's goal is saved to the device with no request; a signed-in
 * learner's goal is saved with PUT; a failed save keeps the previous goal and retrySave sends the last choice again.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, waitFor, act } from "@testing-library/react";
import { useHskGoal } from "../hooks/useHskGoal";
import { GUEST_HSK_GOAL_KEY } from "../services/hskGoalStorage";
import { fetchHskGoal, putHskGoal } from "../services/hskGoalService";

vi.mock("../services/hskGoalService", () => ({
  fetchHskGoal: vi.fn(),
  putHskGoal: vi.fn(),
}));

beforeEach(() => {
  localStorage.clear();
  vi.mocked(fetchHskGoal).mockReset();
  vi.mocked(putHskGoal).mockReset();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("useHskGoal, guest", () => {
  it("reads the goal from the device and sends no request", () => {
    localStorage.setItem(GUEST_HSK_GOAL_KEY, "2");
    const { result } = renderHook(() => useHskGoal(false));
    expect(result.current.status).toBe("ready");
    expect(result.current.level).toBe(2);
    expect(fetchHskGoal).not.toHaveBeenCalled();
  });

  it("saves the goal to the device only, with no request", () => {
    const { result } = renderHook(() => useHskGoal(false));
    act(() => result.current.save(2));
    expect(result.current.level).toBe(2);
    expect(localStorage.getItem(GUEST_HSK_GOAL_KEY)).toBe("2");
    expect(putHskGoal).not.toHaveBeenCalled();
    expect(result.current.saveStatus).toBe("idle");
  });

  it("keeps the previous goal and reports a failed save when the device refuses the write", () => {
    localStorage.setItem(GUEST_HSK_GOAL_KEY, "1");
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("QuotaExceededError");
    });
    const { result } = renderHook(() => useHskGoal(false));
    act(() => result.current.save(2));
    expect(result.current.level).toBe(1);
    expect(result.current.saveStatus).toBe("failed");
  });
});

describe("useHskGoal, signed in", () => {
  it("loads the goal from the server", async () => {
    vi.mocked(fetchHskGoal).mockResolvedValue(1);
    const { result } = renderHook(() => useHskGoal(true));
    await waitFor(() => expect(result.current.status).toBe("ready"));
    expect(result.current.level).toBe(1);
  });

  it("saves the goal with PUT and shows the stored level", async () => {
    vi.mocked(fetchHskGoal).mockResolvedValue(1);
    vi.mocked(putHskGoal).mockResolvedValue(2);
    const { result } = renderHook(() => useHskGoal(true));
    await waitFor(() => expect(result.current.status).toBe("ready"));
    act(() => result.current.save(2));
    expect(putHskGoal).toHaveBeenCalledWith(2);
    await waitFor(() => expect(result.current.level).toBe(2));
    expect(result.current.saveStatus).toBe("idle");
  });

  it("keeps the previous goal on a failed save and retries the same choice", async () => {
    vi.mocked(fetchHskGoal).mockResolvedValue(1);
    vi.mocked(putHskGoal).mockRejectedValueOnce(new Error("500")).mockResolvedValueOnce(2);
    const { result } = renderHook(() => useHskGoal(true));
    await waitFor(() => expect(result.current.status).toBe("ready"));
    act(() => result.current.save(2));
    await waitFor(() => expect(result.current.saveStatus).toBe("failed"));
    expect(result.current.level).toBe(1);
    act(() => result.current.retrySave());
    await waitFor(() => expect(result.current.level).toBe(2));
    expect(putHskGoal).toHaveBeenLastCalledWith(2);
    expect(result.current.saveStatus).toBe("idle");
  });

  it("refuses an offline save without a request and keeps the previous goal", async () => {
    vi.mocked(fetchHskGoal).mockResolvedValue(1);
    const online = vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
    const { result } = renderHook(() => useHskGoal(true));
    await waitFor(() => expect(result.current.status).toBe("ready"));
    act(() => result.current.save(2));
    expect(putHskGoal).not.toHaveBeenCalled();
    expect(result.current.saveStatus).toBe("failed");
    expect(result.current.level).toBe(1);
    online.mockRestore();
  });
});
