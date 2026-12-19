/**
 * @file useResponseWindow.test.ts
 * @description Window states for the audio-first answer window (Epic 38 / Story 38-7).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useResponseWindow } from "../hooks/useResponseWindow";

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("useResponseWindow", () => {
  it("counts down whole seconds from the window", () => {
    const { result } = renderHook(() => useResponseWindow({ windowMs: 5000 }));
    expect(result.current).toEqual({ state: "counting", remainingSeconds: 5 });
    act(() => vi.advanceTimersByTime(2000));
    expect(result.current).toEqual({ state: "counting", remainingSeconds: 3 });
  });

  it("expires at zero, calls onExpire once and stays expired", () => {
    const onExpire = vi.fn();
    const { result } = renderHook(() => useResponseWindow({ windowMs: 5000, onExpire }));
    act(() => vi.advanceTimersByTime(5000));
    expect(result.current).toEqual({ state: "expired", remainingSeconds: 0 });
    act(() => vi.advanceTimersByTime(10000));
    expect(result.current.state).toBe("expired");
    expect(onExpire).toHaveBeenCalledTimes(1);
  });

  it("holds the window at full while audio replays, then counts again", () => {
    const { result, rerender } = renderHook(
      (props: { holding: boolean }) =>
        useResponseWindow({ windowMs: 5000, holding: props.holding }),
      { initialProps: { holding: false } },
    );
    act(() => vi.advanceTimersByTime(3000));
    expect(result.current.remainingSeconds).toBe(2);
    rerender({ holding: true });
    expect(result.current).toEqual({ state: "replaying", remainingSeconds: 5 });
    act(() => vi.advanceTimersByTime(8000));
    expect(result.current.remainingSeconds).toBe(5);
    rerender({ holding: false });
    act(() => vi.advanceTimersByTime(1000));
    expect(result.current).toEqual({ state: "counting", remainingSeconds: 4 });
  });

  it("freezes while paused and does not expire", () => {
    const onExpire = vi.fn();
    const { result } = renderHook(() =>
      useResponseWindow({ windowMs: 5000, paused: true, onExpire }),
    );
    act(() => vi.advanceTimersByTime(20000));
    expect(result.current).toEqual({ state: "paused", remainingSeconds: 5 });
    expect(onExpire).not.toHaveBeenCalled();
  });

  it("does not run when disabled", () => {
    const { result } = renderHook(() => useResponseWindow({ windowMs: 5000, enabled: false }));
    act(() => vi.advanceTimersByTime(20000));
    expect(result.current.remainingSeconds).toBe(5);
  });
});
