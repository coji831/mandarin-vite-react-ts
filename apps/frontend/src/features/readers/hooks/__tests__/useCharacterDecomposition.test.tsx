/**
 * @file hooks/__tests__/useCharacterDecomposition.test.tsx
 * @description useCharacterDecomposition (Epic 54 / Story 54-4): loads the parts of the glyph,
 * reports a failed request as an error and an unreachable one as offline, and retry asks again
 * for the same glyph. The decomposition service is mocked; no server is reached.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor, act } from "@testing-library/react";
import { useCharacterDecomposition } from "../useCharacterDecomposition";
import { fetchCharacterDecomposition } from "../../services/characterDecompositionService";

vi.mock("../../services/characterDecompositionService", () => ({
  fetchCharacterDecomposition: vi.fn(),
}));

const PARTS = [{ glyph: "口", type: "semantic", meaning: "mouth", isRadical: true }];

describe("useCharacterDecomposition", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("loads the parts of the glyph", async () => {
    vi.mocked(fetchCharacterDecomposition).mockResolvedValue({
      glyph: "喜",
      components: PARTS,
    } as never);

    const { result } = renderHook(() => useCharacterDecomposition("喜"));
    expect(result.current.status).toBe("loading");

    await waitFor(() => expect(result.current.status).toBe("ready"));
    expect(fetchCharacterDecomposition).toHaveBeenCalledWith("喜");
    expect(result.current.parts).toEqual(PARTS);
  });

  it("reports a failed request as an error, and retry asks again and loads", async () => {
    vi.mocked(fetchCharacterDecomposition)
      .mockRejectedValueOnce(new Error("Server error"))
      .mockResolvedValueOnce({ glyph: "喜", components: PARTS } as never);

    const { result } = renderHook(() => useCharacterDecomposition("喜"));
    await waitFor(() => expect(result.current.status).toBe("error"));
    expect(result.current.parts).toEqual([]);

    act(() => {
      result.current.retry();
    });

    await waitFor(() => expect(result.current.status).toBe("ready"));
    expect(fetchCharacterDecomposition).toHaveBeenCalledTimes(2);
    expect(result.current.parts).toEqual(PARTS);
  });

  it("reports an unreachable request as offline", async () => {
    vi.mocked(fetchCharacterDecomposition).mockRejectedValueOnce({ code: "ERR_NETWORK" });

    const { result } = renderHook(() => useCharacterDecomposition("喜"));

    await waitFor(() => expect(result.current.status).toBe("offline"));
  });

  it("does not show the previous glyph's parts while the next glyph loads", async () => {
    vi.mocked(fetchCharacterDecomposition)
      .mockResolvedValueOnce({ glyph: "喜", components: PARTS } as never)
      .mockReturnValueOnce(new Promise(() => undefined));

    const { result, rerender } = renderHook(({ glyph }) => useCharacterDecomposition(glyph), {
      initialProps: { glyph: "喜" },
    });
    await waitFor(() => expect(result.current.status).toBe("ready"));

    rerender({ glyph: "欢" });

    expect(result.current.status).toBe("loading");
    expect(result.current.parts).toEqual([]);
  });
});
