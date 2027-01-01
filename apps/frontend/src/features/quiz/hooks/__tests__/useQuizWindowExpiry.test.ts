/**
 * @file features/quiz/hooks/__tests__/useQuizWindowExpiry.test.ts
 * @description The expired-window index the quiz session page keeps for its live-region announcement.
 */
import { describe, it, expect } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useQuizWindowExpiry } from "../useQuizWindowExpiry";

describe("useQuizWindowExpiry", () => {
  it("starts with no expired question", () => {
    const { result } = renderHook(() => useQuizWindowExpiry());
    expect(result.current.expiredIndex).toBeNull();
  });

  it("records the index of the question whose window expired", () => {
    const { result } = renderHook(() => useQuizWindowExpiry());
    act(() => result.current.markExpired(3));
    expect(result.current.expiredIndex).toBe(3);
  });
});
