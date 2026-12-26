/**
 * A rating the server does not confirm is kept per user and sent later; a session
 * that ends mid-review never turns into a silent guest session.
 */
import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { addPendingRating, readPendingRatings } from "../../services/ratingOutbox";
import { useReview } from "../useReview";

const { mockFetchItems, mockRecordRating, auth } = vi.hoisted(() => ({
  mockFetchItems: vi.fn(),
  mockRecordRating: vi.fn(),
  auth: { isAuthenticated: true, user: { id: "u1" } as { id: string } | null },
}));

vi.mock("../../services/reviewService", () => ({
  reviewService: {
    fetchItems: (...args: unknown[]) => mockFetchItems(...args),
    recordRating: (...args: unknown[]) => mockRecordRating(...args),
  },
}));
vi.mock("features/auth", () => ({ useAuth: () => auth }));

const ITEM = {
  id: "w1",
  itemType: "word",
  itemId: "w1",
  front: "你好",
  back: "nǐ hǎo",
  plainPinyin: "ni",
  correctTone: 3,
  skillDimension: null,
};

async function startAndAnswer() {
  const hook = renderHook(() => useReview());
  await act(async () => hook.result.current.startReview("due", "word"));
  await waitFor(() => expect(hook.result.current.currentItem?.id).toBe("w1"));
  act(() => hook.result.current.submitPinyin("ni3"));
  return hook;
}

beforeEach(() => {
  localStorage.clear();
  auth.isAuthenticated = true;
  auth.user = { id: "u1" };
  mockFetchItems.mockReset().mockResolvedValue([ITEM]);
  mockRecordRating.mockReset().mockResolvedValue({});
});

describe("useReview — unsaved ratings", () => {
  it("keeps a failed rating and says so", async () => {
    mockRecordRating.mockRejectedValue(new Error("offline"));
    const { result } = await startAndAnswer();

    await act(async () => result.current.rateItem("good"));

    expect(result.current.unsaved).toBe(1);
    expect(readPendingRatings("u1")).toMatchObject([{ itemId: "w1", rating: "good" }]);
  });

  it("keeps the rating when the session ended mid-review", async () => {
    const { result, rerender } = await startAndAnswer();
    auth.isAuthenticated = false;
    auth.user = null;
    rerender();

    await act(async () => result.current.rateItem("easy"));

    expect(mockRecordRating).not.toHaveBeenCalled();
    expect(readPendingRatings("u1")).toHaveLength(1);
  });

  it("sends kept ratings at the next review", async () => {
    addPendingRating("u1", { itemType: "word", itemId: "old", rating: "again" });

    const { result } = await startAndAnswer();

    expect(mockRecordRating).toHaveBeenCalledWith("word", "old", "again", undefined);
    expect(readPendingRatings("u1")).toEqual([]);
    expect(result.current.unsaved).toBe(0);
  });

  it("never sends one user's kept ratings as another", async () => {
    addPendingRating("someone-else", { itemType: "word", itemId: "old", rating: "again" });

    await startAndAnswer();

    expect(mockRecordRating).not.toHaveBeenCalled();
  });
});
