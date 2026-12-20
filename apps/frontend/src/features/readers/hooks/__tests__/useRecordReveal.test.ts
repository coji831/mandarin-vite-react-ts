/**
 * @file hooks/__tests__/useRecordReveal.test.ts
 * @description Tests for the reveal logging hook (Epic 40 / Story 40-4): one log per known
 * word id for a signed-in learner, nothing while the word id is unknown, and no request
 * at all for a guest (the route requires auth; a guest would hit a 401 refresh).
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

  it("signed-in tap: logs the reveal once the word id is known", () => {
    renderHook(() => useRecordReveal("w_hao", true));

    expect(mockRecord).toHaveBeenCalledTimes(1);
    expect(mockRecord).toHaveBeenCalledWith("w_hao");
  });

  it("guest tap: makes no reveal request", () => {
    renderHook(() => useRecordReveal("w_hao", false));

    expect(mockRecord).not.toHaveBeenCalled();
  });

  it("logs nothing while the word id is unknown", () => {
    renderHook(() => useRecordReveal(null, true));

    expect(mockRecord).not.toHaveBeenCalled();
  });

  it("does not log again on a re-render with the same word id", () => {
    const { rerender } = renderHook(({ id }: { id: string | null }) => useRecordReveal(id, true), {
      initialProps: { id: "w_hao" },
    });

    rerender({ id: "w_hao" });

    expect(mockRecord).toHaveBeenCalledTimes(1);
  });
});
