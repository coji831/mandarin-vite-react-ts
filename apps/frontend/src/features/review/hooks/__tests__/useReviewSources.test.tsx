/**
 * @file features/review/hooks/__tests__/useReviewSources.test.tsx
 * @description Epic 35 / Story 35-3 (AC3) — the review-sources hook defaults to
 * and queries with canonical `SRS_ITEM_TYPES` queue values, and normalizes a
 * legacy alias passed as `initialType`.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { useReviewSources } from "../useReviewSources";

const { mockFetchItems } = vi.hoisted(() => ({ mockFetchItems: vi.fn() }));

vi.mock("../../services/reviewService", () => ({
  reviewService: { fetchItems: (...args: unknown[]) => mockFetchItems(...args) },
}));

beforeEach(() => {
  mockFetchItems.mockResolvedValue([{ id: "item-1" }]);
});

describe("useReviewSources — canonical queue types (Story 35-3)", () => {
  it("defaults to the canonical pinyin-syllable queue", async () => {
    const { result } = renderHook(() => useReviewSources());

    expect(result.current.selectedType).toBe("pinyin-syllable");
    await waitFor(() => expect(result.current.checking).toBe(false));
    expect(mockFetchItems).toHaveBeenCalledWith("due", "pinyin-syllable", 1);
    expect(mockFetchItems).toHaveBeenCalledWith("recent", "pinyin-syllable", 1);
  });

  it("passes a canonical initialType through", async () => {
    const { result } = renderHook(() => useReviewSources("character-radical"));

    expect(result.current.selectedType).toBe("character-radical");
    await waitFor(() => expect(result.current.checking).toBe(false));
    expect(mockFetchItems).toHaveBeenCalledWith("due", "character-radical", 1);
  });

  it("normalizes a legacy alias to the canonical queue type", async () => {
    const { result } = renderHook(() => useReviewSources("char-radical"));

    expect(result.current.selectedType).toBe("character-radical");
    await waitFor(() => expect(result.current.checking).toBe(false));
    expect(mockFetchItems).toHaveBeenCalledWith("due", "character-radical", 1);
  });

  it("auto-switches from an empty due source to all", async () => {
    mockFetchItems.mockResolvedValue([]);
    const { result } = renderHook(() => useReviewSources("radical"));

    await waitFor(() => expect(result.current.selectedSource).toBe("all"));
    expect(result.current.sourceCounts).toEqual({ due: 0, recent: 0, all: -1 });
  });
});
