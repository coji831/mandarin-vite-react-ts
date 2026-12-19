/**
 * @file hooks/__tests__/usePromptTimer.test.ts
 * @description Timer hook with a pinned clock (Epic 37 Story 37-6): throttled
 * ticks do not drift the time, pause/resume banks time, milestones announce once,
 * completion fires once, finish early reports elapsed only.
 */
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MS_PER_MINUTE } from "../../utils/promptTimer";
import { usePromptTimer } from "../usePromptTimer";

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-14T10:00:00Z"));
});
afterEach(() => vi.useRealTimers());

describe("usePromptTimer", () => {
  it("starts at 15:00 idle and announces the start", () => {
    const { result } = renderHook(() => usePromptTimer());
    expect(result.current.phase).toBe("idle");
    expect(result.current.remainingMs).toBe(15 * MS_PER_MINUTE);
    act(() => result.current.start());
    expect(result.current.phase).toBe("running");
    expect(result.current.announcement).toMatch(/started/i);
  });

  it("reads the right time after one long (throttled) gap, not by counting ticks", () => {
    const { result } = renderHook(() => usePromptTimer());
    act(() => result.current.start());
    // One jump of 3 minutes with a single tick: no per-tick drift.
    act(() => {
      vi.advanceTimersByTime(3 * MS_PER_MINUTE);
    });
    expect(result.current.elapsedMs).toBe(3 * MS_PER_MINUTE);
  });

  it("banks time on pause and does not count the paused span", () => {
    const { result } = renderHook(() => usePromptTimer());
    act(() => result.current.start());
    act(() => {
      vi.advanceTimersByTime(2 * MS_PER_MINUTE);
    });
    act(() => result.current.pause());
    expect(result.current.phase).toBe("paused");
    act(() => {
      vi.advanceTimersByTime(10 * MS_PER_MINUTE);
    });
    expect(result.current.readElapsed()).toBe(2 * MS_PER_MINUTE);
    act(() => result.current.resume());
    act(() => {
      vi.advanceTimersByTime(MS_PER_MINUTE);
    });
    expect(result.current.elapsedMs).toBe(3 * MS_PER_MINUTE);
  });

  it("announces 5 min left and 1 min left once each, then done once", () => {
    const onComplete = vi.fn();
    const { result } = renderHook(() => usePromptTimer({ onComplete }));
    act(() => result.current.start());
    act(() => {
      vi.advanceTimersByTime(10 * MS_PER_MINUTE);
    });
    expect(result.current.announcement).toBe("5 minutes left.");
    act(() => {
      vi.advanceTimersByTime(4 * MS_PER_MINUTE);
    });
    expect(result.current.announcement).toBe("1 minute left.");
    act(() => {
      vi.advanceTimersByTime(2 * MS_PER_MINUTE);
    });
    expect(result.current.phase).toBe("done");
    expect(result.current.remainingMs).toBe(0);
    expect(result.current.announcement).toMatch(/time is up/i);
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it("finish early returns the elapsed milliseconds and stops", () => {
    const { result } = renderHook(() => usePromptTimer());
    act(() => result.current.start());
    act(() => {
      vi.advanceTimersByTime(4 * MS_PER_MINUTE + 5000);
    });
    let elapsed = 0;
    act(() => {
      elapsed = result.current.finishEarly();
    });
    expect(elapsed).toBe(4 * MS_PER_MINUTE + 5000);
    expect(result.current.phase).toBe("stopped");
  });
});
