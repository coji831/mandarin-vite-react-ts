/**
 * useLessonStepper.test.ts — Epic 46 / Story 46-3. The step sequence, the clamps at both ends, Done, and the
 * empty lesson that never starts.
 */
import { describe, it, expect } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useLessonStepper } from "../useLessonStepper";

describe("useLessonStepper", () => {
  it("starts inactive and steps Next then Done", () => {
    const { result } = renderHook(() => useLessonStepper(2));
    expect(result.current.active).toBe(false);
    act(() => result.current.start());
    expect(result.current).toMatchObject({ active: true, index: 0, isFirst: true, isLast: false });
    act(() => result.current.next());
    expect(result.current).toMatchObject({ index: 1, isFirst: false, isLast: true });
    act(() => result.current.next());
    expect(result.current.index).toBe(1);
    act(() => result.current.done());
    expect(result.current).toMatchObject({ active: false, index: 0 });
  });

  it("Back clamps at the first step", () => {
    const { result } = renderHook(() => useLessonStepper(3));
    act(() => result.current.start());
    act(() => result.current.back());
    expect(result.current.index).toBe(0);
    act(() => result.current.next());
    act(() => result.current.back());
    expect(result.current.index).toBe(0);
  });

  it("never starts on an empty lesson", () => {
    const { result } = renderHook(() => useLessonStepper(0));
    act(() => result.current.start());
    expect(result.current.active).toBe(false);
  });

  it("closes when the lesson size changes", () => {
    const { result, rerender } = renderHook(({ n }) => useLessonStepper(n), {
      initialProps: { n: 2 },
    });
    act(() => result.current.start());
    rerender({ n: 3 });
    expect(result.current.active).toBe(false);
  });
});
