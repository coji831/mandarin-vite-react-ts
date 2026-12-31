/**
 * useReadLevel.test.tsx — Epic 55 / Story 55-9. The HSK goal sets the read level only until the learner chooses one on
 * this device; a chosen level always wins; HSK 1 is the fallback when no goal is set.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useReadLevel } from "../useReadLevel";
import { useReadLevelStore } from "../../stores/readLevelStore";
import { GUEST_HSK_GOAL_KEY } from "features/hsk";

vi.mock("features/auth", () => ({
  useAuth: () => ({ isAuthenticated: false, isLoading: false }),
}));

beforeEach(() => {
  localStorage.clear();
  useReadLevelStore.setState({ level: 1, chosen: false });
});

describe("useReadLevel", () => {
  it("uses the goal as the default for a reader who has not chosen a level", () => {
    localStorage.setItem(GUEST_HSK_GOAL_KEY, "2");
    const { result } = renderHook(() => useReadLevel());
    expect(result.current.level).toBe(2);
  });

  it("falls back to HSK 1 when there is no goal and no choice", () => {
    const { result } = renderHook(() => useReadLevel());
    expect(result.current.level).toBe(1);
  });

  it("keeps a level the learner chose over the goal", () => {
    localStorage.setItem(GUEST_HSK_GOAL_KEY, "2");
    const { result } = renderHook(() => useReadLevel());
    act(() => result.current.setLevel(4));
    expect(result.current.level).toBe(4);
    expect(useReadLevelStore.getState().chosen).toBe(true);
  });
});
