/**
 * @file hooks/__tests__/useLoopPreviews.test.ts
 * @description Unit tests for the M1 preview seam (Epic 30 Story 30-5):
 * both previews are `null` and the seam performs no network call.
 */
import { renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useLoopPreviews } from "../useLoopPreviews";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("useLoopPreviews", () => {
  it("returns both previews null with no network call", () => {
    const fetchSpy = typeof globalThis.fetch === "function" ? vi.spyOn(globalThis, "fetch") : null;
    const openSpy = vi.spyOn(XMLHttpRequest.prototype, "open");

    const { result } = renderHook(() => useLoopPreviews());

    expect(result.current.isLoading).toBe(false);
    expect(result.current.error).toBe(false);
    expect(result.current.standardHsk).toBeNull();
    expect(result.current.fastCasual).toBeNull();
    expect(typeof result.current.retry).toBe("function");
    expect(() => result.current.retry()).not.toThrow();

    if (fetchSpy) expect(fetchSpy).not.toHaveBeenCalled();
    expect(openSpy).not.toHaveBeenCalled();
  });
});
