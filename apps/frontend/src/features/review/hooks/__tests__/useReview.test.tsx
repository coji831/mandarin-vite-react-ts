/**
 * @file features/review/hooks/__tests__/useReview.test.tsx
 * @description Epic 35 / Story 35-3 (F2) — the rating call site threads the
 * current item's `skillDimension` into `reviewService.recordRating`: a word
 * (`digital_recognition`) item sends its dimension; a legacy/null-dimension
 * item stays on the legacy path.
 */
import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ReviewItem } from "../../types";
import { useReview } from "../useReview";

const { mockFetchItems, mockRecordRating } = vi.hoisted(() => ({
  mockFetchItems: vi.fn(),
  mockRecordRating: vi.fn(),
}));

vi.mock("../../services/reviewService", () => ({
  reviewService: {
    fetchItems: (...args: unknown[]) => mockFetchItems(...args),
    recordRating: (...args: unknown[]) => mockRecordRating(...args),
  },
}));

vi.mock("features/auth", () => ({
  useAuth: () => ({ isAuthenticated: true, user: { id: "u1" }, isLoading: false }),
}));

const WORD_ITEM: ReviewItem = {
  id: "word-1",
  itemType: "word",
  itemId: "word-1",
  front: "你好",
  back: "nǐ hǎo",
  plainPinyin: "ni",
  correctTone: 3,
  skillDimension: "digital_recognition",
};

const LEGACY_ITEM: ReviewItem = {
  id: "ch_1",
  itemType: "pinyin-syllable",
  itemId: "ch_1",
  front: "nǐ hǎo",
  back: "hello",
  plainPinyin: "ni",
  correctTone: 3,
  skillDimension: null,
};

beforeEach(() => {
  mockFetchItems.mockReset();
  mockRecordRating.mockReset();
  mockRecordRating.mockResolvedValue({
    nextReview: "2026-12-19T00:00:00Z",
    intervalDays: 1,
    studyCount: 1,
  });
});

describe("useReview — rating carries skillDimension (Story 35-3, F2)", () => {
  it("passes digital_recognition for a word item", async () => {
    mockFetchItems.mockResolvedValue([WORD_ITEM]);

    const { result } = renderHook(() => useReview());

    await act(async () => {
      result.current.startReview("due", "word");
    });
    await waitFor(() => expect(result.current.currentItem?.id).toBe("word-1"));

    act(() => result.current.submitPinyin("ni3"));
    expect(result.current.step).toBe("result");

    await act(async () => {
      await result.current.rateItem("good");
    });

    expect(mockRecordRating).toHaveBeenCalledWith("word", "word-1", "good", "digital_recognition");
  });

  it("passes the null dimension through for a legacy item", async () => {
    mockFetchItems.mockResolvedValue([LEGACY_ITEM]);

    const { result } = renderHook(() => useReview());

    await act(async () => {
      result.current.startReview("due", "pinyin-syllable");
    });
    await waitFor(() => expect(result.current.currentItem?.id).toBe("ch_1"));

    act(() => result.current.submitPinyin("ni3"));
    expect(result.current.step).toBe("result");

    await act(async () => {
      await result.current.rateItem("easy");
    });

    expect(mockRecordRating).toHaveBeenCalledWith("pinyin-syllable", "ch_1", "easy", null);
  });
});

describe("useReview — revealAnswer on window expiry (Epic 38 / Story 38-7)", () => {
  it("moves to the result step as unanswered-incorrect without rating or advancing", async () => {
    mockFetchItems.mockResolvedValue([WORD_ITEM, LEGACY_ITEM]);

    const { result } = renderHook(() => useReview());
    await act(async () => {
      result.current.startReview("due", "word");
    });
    await waitFor(() => expect(result.current.currentItem?.id).toBe("word-1"));

    act(() => result.current.revealAnswer());

    expect(result.current.step).toBe("result");
    expect(result.current.pinyinCorrect).toBe(false);
    expect(result.current.sessionResult.pinyinTotal).toBe(1);
    expect(result.current.sessionResult.pinyinCorrect).toBe(0);
    expect(result.current.currentItem?.id).toBe("word-1");
    expect(mockRecordRating).not.toHaveBeenCalled();
  });

  it("is a no-op once the answer is already shown", async () => {
    mockFetchItems.mockResolvedValue([WORD_ITEM]);
    const { result } = renderHook(() => useReview());
    await act(async () => {
      result.current.startReview("due", "word");
    });
    await waitFor(() => expect(result.current.currentItem?.id).toBe("word-1"));
    act(() => result.current.submitPinyin("ni3"));
    act(() => result.current.revealAnswer());
    expect(result.current.sessionResult.pinyinTotal).toBe(1);
  });
});
