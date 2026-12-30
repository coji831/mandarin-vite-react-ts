/**
 * @file hooks/__tests__/useFinishPassage.test.ts
 * @description "Finish reading" marks a text finished for a signed-in learner only, and a failed
 * save keeps the reader in place (Epic 54 / Story 54-3).
 */
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readingProgressService } from "../../services/readingProgressService";
import { useFinishPassage } from "../useFinishPassage";

describe("useFinishPassage", () => {
  beforeEach(() => {
    vi.spyOn(readingProgressService, "completePassage").mockResolvedValue(undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("marks the text finished for a signed-in learner and resolves true", async () => {
    const { result } = renderHook(() => useFinishPassage("p-1", true));

    let ok = false;
    await act(async () => {
      ok = await result.current.finish();
    });

    expect(ok).toBe(true);
    expect(readingProgressService.completePassage).toHaveBeenCalledWith("p-1");
    expect(result.current.status).toBe("idle");
  });

  it("makes no request for a guest and resolves true so the page only returns", async () => {
    const { result } = renderHook(() => useFinishPassage("p-1", false));

    let ok = false;
    await act(async () => {
      ok = await result.current.finish();
    });

    expect(ok).toBe(true);
    expect(readingProgressService.completePassage).not.toHaveBeenCalled();
  });

  it("keeps the reader in place on a failed save and reports the error", async () => {
    vi.spyOn(readingProgressService, "completePassage").mockRejectedValue(new Error("network"));
    const { result } = renderHook(() => useFinishPassage("p-1", true));

    let ok = true;
    await act(async () => {
      ok = await result.current.finish();
    });

    expect(ok).toBe(false);
    expect(result.current.status).toBe("error");
  });

  it("resolves false without a passage id and makes no request", async () => {
    const { result } = renderHook(() => useFinishPassage(null, true));

    let ok = true;
    await act(async () => {
      ok = await result.current.finish();
    });

    expect(ok).toBe(false);
    expect(readingProgressService.completePassage).not.toHaveBeenCalled();
  });
});
