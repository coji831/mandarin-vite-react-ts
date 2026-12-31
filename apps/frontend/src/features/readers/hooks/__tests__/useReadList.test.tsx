/**
 * @file hooks/__tests__/useReadList.test.tsx
 * @description useReadList (Epic 54 / Story 54-2): loads the remembered level's texts, reports a
 * failed load as an error with a retry, and moves to the nearest easier level that has texts
 * ("Show an easier level"), staying put when none does. The hook has no offline state of its
 * own: the page reads `navigator.onLine` and passes it to ReadList, so a network failure shows
 * here as an error. The passage service is mocked; no server is reached.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor, act } from "@testing-library/react";
import { useReadList } from "../useReadList";
import { fetchPassages } from "../../services/passageService";
import { useReadLevelStore } from "../../stores/readLevelStore";
import type { PassageSummary } from "../../types/api";

vi.mock("features/auth", () => ({
  useAuth: () => ({ isAuthenticated: false, isLoading: false }),
}));
vi.mock("features/hsk/services/hskGoalService", () => ({
  fetchHskGoal: vi.fn(async () => null),
  putHskGoal: vi.fn(),
}));
vi.mock("../../services/passageService", () => ({
  fetchPassages: vi.fn(),
}));

const TEA: PassageSummary = {
  id: "p_tea",
  title: "At the tea shop",
  hskLevel: 1,
  knownShare: 0.5,
  completed: false,
};
const WEEKEND: PassageSummary = {
  id: "p_weekend",
  title: "A weekend plan",
  hskLevel: 1,
  knownShare: 0.9,
  completed: true,
};

/** Texts by level: HSK 1 has two, HSK 2 has none, HSK 3 has none. */
function byLevel(level: number): PassageSummary[] {
  return level === 1 ? [TEA, WEEKEND] : [];
}

describe("useReadList", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useReadLevelStore.setState({ level: 1, chosen: true });
    vi.mocked(fetchPassages).mockImplementation(async (hskLevel?: number) =>
      byLevel(hskLevel ?? 1),
    );
  });

  it("loads the remembered level's texts in list order", async () => {
    const { result } = renderHook(() => useReadList());

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(fetchPassages).toHaveBeenCalledWith(1);
    // Unfinished first, so TEA comes before the finished WEEKEND.
    expect(result.current.passages.map((p) => p.id)).toEqual(["p_tea", "p_weekend"]);
    expect(result.current.hasError).toBe(false);
    expect(result.current.isEmpty).toBe(false);
  });

  it("reports a failed load as an error and retries it", async () => {
    vi.mocked(fetchPassages).mockRejectedValueOnce(new Error("Network Error"));
    const { result } = renderHook(() => useReadList());

    await waitFor(() => expect(result.current.hasError).toBe(true));
    expect(result.current.passages).toEqual([]);

    act(() => {
      result.current.retry();
    });
    // `hasError` clears as the retry starts, so wait for the texts themselves.
    await waitFor(() => expect(result.current.passages).toHaveLength(2));
    expect(result.current.hasError).toBe(false);
  });

  it("reports an empty level when it has no texts", async () => {
    useReadLevelStore.setState({ level: 2, chosen: true });
    const { result } = renderHook(() => useReadList());

    await waitFor(() => expect(result.current.isEmpty).toBe(true));
  });

  it("moves to the nearest easier level that has texts", async () => {
    useReadLevelStore.setState({ level: 3, chosen: true });
    const { result } = renderHook(() => useReadList());
    await waitFor(() => expect(result.current.isEmpty).toBe(true));

    await act(async () => {
      await result.current.showEasierLevel();
    });

    // HSK 2 is empty and HSK 1 has texts, so the level becomes 1.
    expect(fetchPassages).toHaveBeenCalledWith(2);
    expect(fetchPassages).toHaveBeenCalledWith(1);
    expect(result.current.level).toBe(1);
  });

  it("stays on the level when no easier level has texts", async () => {
    vi.mocked(fetchPassages).mockResolvedValue([]);
    useReadLevelStore.setState({ level: 3, chosen: true });
    const { result } = renderHook(() => useReadList());
    await waitFor(() => expect(result.current.isEmpty).toBe(true));

    await act(async () => {
      await result.current.showEasierLevel();
    });

    expect(result.current.level).toBe(3);
  });
});
