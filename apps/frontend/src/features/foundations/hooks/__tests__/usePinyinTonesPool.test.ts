/**
 * @file features/foundations/hooks/__tests__/usePinyinTonesPool.test.ts
 * @description The pinyin/tones pool hook: a failed load shows the error, and `retry` loads the pool again. Without
 * the refetch, the retry cleared the error and the page stayed in the loading state.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor, act } from "@testing-library/react";
import { foundationsService } from "../../services/foundationsService";
import type { PinyinTonesPool } from "../../types";
import { usePinyinTonesPool } from "../usePinyinTonesPool";

vi.mock("../../services/foundationsService", () => ({
  foundationsService: { getPinyinTonesPool: vi.fn() },
}));

const pool = { initials: [], finals: [], tones: [] } as unknown as PinyinTonesPool;

describe("usePinyinTonesPool", () => {
  beforeEach(() => {
    vi.mocked(foundationsService.getPinyinTonesPool).mockReset();
  });

  it("loads the pool on mount", async () => {
    vi.mocked(foundationsService.getPinyinTonesPool).mockResolvedValue(pool);

    const { result } = renderHook(() => usePinyinTonesPool());

    await waitFor(() => expect(result.current.data).toBe(pool));
    expect(result.current.hasError).toBe(false);
    expect(foundationsService.getPinyinTonesPool).toHaveBeenCalledTimes(1);
  });

  it("shows the error when the load fails", async () => {
    vi.mocked(foundationsService.getPinyinTonesPool).mockRejectedValue(new Error("offline"));

    const { result } = renderHook(() => usePinyinTonesPool());

    await waitFor(() => expect(result.current.hasError).toBe(true));
    expect(result.current.data).toBeNull();
  });

  it("retry requests the pool again and leaves the error state once it loads", async () => {
    vi.mocked(foundationsService.getPinyinTonesPool)
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce(pool);

    const { result } = renderHook(() => usePinyinTonesPool());
    await waitFor(() => expect(result.current.hasError).toBe(true));

    act(() => result.current.retry());

    expect(result.current.hasError).toBe(false);
    await waitFor(() => expect(result.current.data).toBe(pool));
    expect(foundationsService.getPinyinTonesPool).toHaveBeenCalledTimes(2);
    expect(result.current.hasError).toBe(false);
  });
});
