/**
 * useExamMock.test.tsx — Epic 46 / Story 46-7. Countdown from the stored deadline (fake timers), autosubmit once at
 * zero with the answers given, keyboard-free selection, offline keeps answers and disables Submit, error retries.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { MOCK, SCORE } from "../../__fixtures__/examFixtures";
import { useExamSessionStore } from "../../stores";
import { useExamMock } from "../useExamMock";

const submitMock = vi.fn();
let online = true;
let authed = false;

vi.mock("../../services", () => ({ submitMock: (...a: unknown[]) => submitMock(...a) }));
vi.mock("features/auth", () => ({ useAuth: () => ({ isAuthenticated: authed }) }));
vi.mock("features/audio-first", () => ({ useOnlineStatus: () => online }));

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-22T10:00:00Z"));
  submitMock.mockReset();
  online = true;
  authed = false;
  useExamSessionStore.setState({ guestAttempts: [] });
  useExamSessionStore.getState().reset();
  useExamSessionStore.getState().begin(MOCK, Date.now());
});

afterEach(() => vi.useRealTimers());

describe("useExamMock", () => {
  it("counts down from the time limit", () => {
    const { result } = renderHook(() => useExamMock());
    expect(result.current.secondsLeft).toBe(120);
    act(() => vi.advanceTimersByTime(5000));
    expect(result.current.secondsLeft).toBe(115);
    expect(result.current.timeUp).toBe(false);
  });

  it("selects, moves next and back, and marks the last item", () => {
    const { result } = renderHook(() => useExamMock());
    act(() => result.current.select("a"));
    expect(result.current.selectedOptionId).toBe("a");
    expect(result.current.answeredCount).toBe(1);
    act(() => result.current.next());
    expect(result.current.index).toBe(1);
    expect(result.current.isLast).toBe(true);
    act(() => result.current.back());
    expect(result.current.index).toBe(0);
  });

  it("autosubmits once at zero with the answers given, then finishes", async () => {
    submitMock.mockResolvedValue(SCORE);
    const { result } = renderHook(() => useExamMock());
    act(() => result.current.select("a"));
    await act(async () => {
      vi.advanceTimersByTime(120_000);
    });
    expect(submitMock).toHaveBeenCalledTimes(1);
    expect(submitMock).toHaveBeenCalledWith({ level: 1, part: "reading", seed: 7 }, [
      { itemId: "i-1", optionId: "a" },
    ]);
    expect(useExamSessionStore.getState().score).toEqual(SCORE);
    expect(useExamSessionStore.getState().guestAttempts).toHaveLength(1);
  });

  it("time up is an explicit state that locks selection while the submit is in flight", async () => {
    submitMock.mockReturnValue(new Promise(() => undefined));
    const { result } = renderHook(() => useExamMock());
    await act(async () => {
      vi.advanceTimersByTime(121_000);
    });
    expect(result.current.timeUp).toBe(true);
    expect(result.current.secondsLeft).toBe(0);
    expect(result.current.submitStatus).toBe("submitting");
    act(() => result.current.select("a"));
    expect(result.current.answeredCount).toBe(0);
  });

  it("offline: Submit is disabled, answers are kept, and time-up waits for the connection", async () => {
    online = false;
    submitMock.mockResolvedValue(SCORE);
    const { result, rerender } = renderHook(() => useExamMock());
    act(() => result.current.select("a"));
    expect(result.current.submitDisabled).toBe(true);
    act(() => result.current.submit());
    expect(submitMock).not.toHaveBeenCalled();
    await act(async () => {
      vi.advanceTimersByTime(120_000);
    });
    expect(submitMock).not.toHaveBeenCalled();
    expect(result.current.answeredCount).toBe(1);
    online = true;
    await act(async () => rerender());
    expect(submitMock).toHaveBeenCalledTimes(1);
  });

  it("a failed submit keeps the answers and a retry sends again", async () => {
    submitMock.mockRejectedValueOnce(new Error("boom")).mockResolvedValueOnce(SCORE);
    const { result } = renderHook(() => useExamMock());
    act(() => result.current.select("a"));
    await act(async () => result.current.submit());
    expect(result.current.submitStatus).toBe("error");
    expect(result.current.answeredCount).toBe(1);
    await act(async () => result.current.submit());
    expect(result.current.submitStatus).toBe("done");
  });

  it("does not record a guest attempt for a signed-in user", async () => {
    authed = true;
    submitMock.mockResolvedValue(SCORE);
    const { result } = renderHook(() => useExamMock());
    await act(async () => result.current.submit());
    expect(useExamSessionStore.getState().guestAttempts).toHaveLength(0);
  });
});
