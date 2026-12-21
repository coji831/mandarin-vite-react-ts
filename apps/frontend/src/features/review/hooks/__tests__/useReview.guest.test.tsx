/**
 * @file features/review/hooks/__tests__/useReview.guest.test.tsx
 * @description Story 45-06 (amended 2026-12-21) — a guest rating in useReview
 * calls recordGuestRating once with the item's id and the rating as the grade,
 * makes no network request, and writes nothing to storage. The authenticated
 * path is covered by useReview.test.tsx.
 */
import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ReviewItem } from "../../types";
import { useReview } from "../useReview";

const { mockFetchGuestItems, mockRecordGuestRating, mockRecordRating } = vi.hoisted(() => ({
  mockFetchGuestItems: vi.fn(),
  mockRecordGuestRating: vi.fn(),
  mockRecordRating: vi.fn(),
}));

vi.mock("../../services/guestReviewSource", () => ({
  fetchGuestReviewItems: (...args: unknown[]) => mockFetchGuestItems(...args),
  recordGuestRating: (...args: unknown[]) => mockRecordGuestRating(...args),
}));

vi.mock("../../services/reviewService", () => ({
  reviewService: {
    fetchItems: vi.fn(),
    recordRating: (...args: unknown[]) => mockRecordRating(...args),
  },
}));

vi.mock("features/auth", () => ({
  useAuth: () => ({ isAuthenticated: false, user: null, isLoading: false }),
}));

const GUEST_ITEM: ReviewItem = {
  id: "guest-pinyin-好",
  itemType: "pinyin-syllable",
  itemId: "好",
  front: "hǎo",
  back: "hao",
  plainPinyin: "hao",
  correctTone: 3,
  skillDimension: null,
};

const fetchSpy = vi.fn();
const setItemSpy = vi.fn();

beforeEach(() => {
  mockFetchGuestItems.mockReset();
  mockRecordGuestRating.mockReset();
  mockRecordRating.mockReset();
  fetchSpy.mockReset();
  setItemSpy.mockReset();
  mockFetchGuestItems.mockResolvedValue([GUEST_ITEM]);
  vi.stubGlobal("fetch", fetchSpy);
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(setItemSpy);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("useReview — guest rating (Story 45-06)", () => {
  it("schedules the rating in memory once, keyed by item.id, with the rating as grade", async () => {
    const { result } = renderHook(() => useReview());

    await act(async () => {
      result.current.startReview("due", "pinyin-syllable");
    });
    await waitFor(() => expect(result.current.currentItem?.id).toBe("guest-pinyin-好"));

    act(() => result.current.submitPinyin("hao3"));
    expect(result.current.step).toBe("result");

    await act(async () => {
      await result.current.rateItem("good");
    });

    expect(mockRecordGuestRating).toHaveBeenCalledTimes(1);
    expect(mockRecordGuestRating).toHaveBeenCalledWith("guest-pinyin-好", "good");
    expect(result.current.sessionResult.ratings.good).toBe(1);
  });

  it("makes no request, no authenticated rating call and no storage write", async () => {
    const { result } = renderHook(() => useReview());

    await act(async () => {
      result.current.startReview("due", "pinyin-syllable");
    });
    await waitFor(() => expect(result.current.currentItem?.id).toBe("guest-pinyin-好"));

    act(() => result.current.submitPinyin("hao3"));
    await act(async () => {
      await result.current.rateItem("again");
    });

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(mockRecordRating).not.toHaveBeenCalled();
    expect(setItemSpy).not.toHaveBeenCalled();
  });
});
