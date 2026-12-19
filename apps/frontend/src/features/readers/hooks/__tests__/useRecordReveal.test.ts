/**
 * @file hooks/__tests__/useRecordReveal.test.ts
 * @description Tests for the reveal logging hook (Epic 40 / Story 40-4): one log per known
 * word id, nothing while the word id is unknown.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook } from "@testing-library/react";
import { useRecordReveal } from "../useRecordReveal";

const mockRecord = vi.fn();

vi.mock("../../services/wordLookupService", () => ({
  recordWordReveal: (wordId: string) => mockRecord(wordId),
}));

describe("useRecordReveal", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRecord.mockResolvedValue(undefined);
  });

  it("logs the reveal once the word id is known", () => {
    renderHook(() => useRecordReveal("w_hao"));

    expect(mockRecord).toHaveBeenCalledTimes(1);
    expect(mockRecord).toHaveBeenCalledWith("w_hao");
  });

  it("logs nothing while the word id is unknown", () => {
    renderHook(() => useRecordReveal(null));

    expect(mockRecord).not.toHaveBeenCalled();
  });

  it("does not log again on a re-render with the same word id", () => {
    const { rerender } = renderHook(({ id }: { id: string | null }) => useRecordReveal(id), {
      initialProps: { id: "w_hao" },
    });

    rerender({ id: "w_hao" });

    expect(mockRecord).toHaveBeenCalledTimes(1);
  });
});
