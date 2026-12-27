/**
 * @file features/session/hooks/__tests__/useSessionRun.test.tsx
 * @description Tests for the daily run's state: the load (ready, failed, reload), the step transitions and the rating
 *   status (sending, saved, kept). The run service and the auth hook are mocked.
 * Epic 51 / Story 51-6.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReviewItem } from "../../../review/types";

const mocks = vi.hoisted(() => ({
  fetchRunItem: vi.fn(),
  fetchRunPassage: vi.fn(),
  recordRunRating: vi.fn(),
  auth: { isAuthenticated: true, user: { id: "user-1" } },
}));

vi.mock("../../services/runService", () => ({
  fetchRunItem: mocks.fetchRunItem,
  fetchRunPassage: mocks.fetchRunPassage,
  recordRunRating: mocks.recordRunRating,
}));
vi.mock("../../../auth", () => ({
  useAuth: () => mocks.auth,
}));

import { useSessionRun } from "../useSessionRun";

const item: ReviewItem = {
  id: "w1",
  itemType: "word",
  itemId: "word-ni",
  front: "nǐ",
  back: "you",
  plainPinyin: "ni",
  correctTone: 3,
  meaning: "you",
};

describe("useSessionRun", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.fetchRunItem.mockResolvedValue(item);
    mocks.fetchRunPassage.mockResolvedValue(null);
    mocks.recordRunRating.mockResolvedValue(true);
  });

  it("loads the card and starts on the front step", async () => {
    const { result } = renderHook(() => useSessionRun());
    expect(result.current.loadStatus).toBe("loading");

    await waitFor(() => expect(result.current.loadStatus).toBe("ready"));
    expect(result.current.item).toEqual(item);
    expect(result.current.step).toBe("front");
    expect(mocks.fetchRunItem).toHaveBeenCalledWith(true);
  });

  it("reports failed when the load rejects, and reload tries again", async () => {
    mocks.fetchRunItem.mockRejectedValueOnce(new Error("down"));
    const { result } = renderHook(() => useSessionRun());
    await waitFor(() => expect(result.current.loadStatus).toBe("failed"));

    act(() => result.current.reload());
    await waitFor(() => expect(result.current.loadStatus).toBe("ready"));
    expect(mocks.fetchRunItem).toHaveBeenCalledTimes(2);
  });

  it("walks the steps front, answer, read, sentence and then the summary", async () => {
    const { result } = renderHook(() => useSessionRun());
    await waitFor(() => expect(result.current.loadStatus).toBe("ready"));

    act(() => result.current.showAnswer());
    expect(result.current.step).toBe("answer");
    act(() => result.current.skipToRead());
    expect(result.current.step).toBe("read");
    act(() => result.current.readDone());
    expect(result.current.step).toBe("sentence");
    act(() => result.current.finish());
    expect(result.current.step).toBe("summary");
  });

  it("moves to miss on Again and keeps the rating", async () => {
    const { result } = renderHook(() => useSessionRun());
    await waitFor(() => expect(result.current.loadStatus).toBe("ready"));
    act(() => result.current.showAnswer());

    act(() => result.current.rate("again"));

    expect(result.current.step).toBe("miss");
    expect(result.current.lastRating).toBe("again");
    expect(mocks.recordRunRating).toHaveBeenCalledWith("user-1", item, "again");
    await waitFor(() => expect(result.current.ratingStatus).toBe("saved"));
  });

  it("moves to read-rated on Good and reports kept when the outbox keeps it", async () => {
    mocks.recordRunRating.mockResolvedValueOnce(false);
    const { result } = renderHook(() => useSessionRun());
    await waitFor(() => expect(result.current.loadStatus).toBe("ready"));
    act(() => result.current.showAnswer());

    act(() => result.current.rate("good"));

    expect(result.current.step).toBe("readRated");
    await waitFor(() => expect(result.current.ratingStatus).toBe("kept"));
  });

  it("reports kept when the rating call throws", async () => {
    mocks.recordRunRating.mockRejectedValueOnce(new Error("offline"));
    const { result } = renderHook(() => useSessionRun());
    await waitFor(() => expect(result.current.loadStatus).toBe("ready"));
    act(() => result.current.showAnswer());

    act(() => result.current.rate("easy"));

    await waitFor(() => expect(result.current.ratingStatus).toBe("kept"));
  });

  it("does not rate when there is no card", async () => {
    mocks.fetchRunItem.mockResolvedValueOnce(null);
    const { result } = renderHook(() => useSessionRun());
    await waitFor(() => expect(result.current.loadStatus).toBe("ready"));

    act(() => result.current.rate("good"));

    expect(mocks.recordRunRating).not.toHaveBeenCalled();
    expect(result.current.step).toBe("front");
  });
});
