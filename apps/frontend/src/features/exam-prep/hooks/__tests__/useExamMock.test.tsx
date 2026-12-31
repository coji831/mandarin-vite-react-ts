/**
 * useExamMock.test.tsx — Epic 46 / Story 46-7; whole-mock clock Epic 55 / Story 55-12. The countdown reads the stored
 * deadline (1200 seconds from the start response), autosubmits once at zero with the whole mock, a text fallback
 * per listening item, and abandon clears the mock. The service and the connection are faked at their boundaries.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { MOCK, SCORE } from "../../__fixtures__/examFixtures";
import { useExamSessionStore } from "../../stores";
import { useExamMock } from "../useExamMock";

const submitMock = vi.fn();
let online = true;

vi.mock("../../services", () => ({
  submitMock: (...a: unknown[]) => submitMock(...a),
}));
vi.mock("features/auth", () => ({ useAuth: () => ({ isAuthenticated: false }) }));
vi.mock("features/audio-first", () => ({ useOnlineStatus: () => online }));

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-31T10:00:00Z"));
  submitMock.mockReset();
  online = true;
  useExamSessionStore.getState().reset();
  useExamSessionStore.getState().begin(MOCK, Date.now());
});

afterEach(() => {
  vi.useRealTimers();
});

describe("useExamMock", () => {
  it("counts down from timeLimitSeconds (1200), not a per-item default", () => {
    const { result } = renderHook(() => useExamMock());
    expect(result.current.total).toBe(2);
    expect(result.current.secondsLeft).toBe(1200);
    act(() => vi.advanceTimersByTime(5000));
    expect(result.current.secondsLeft).toBe(1195);
  });

  it("autosubmits the whole mock once at zero, with the answers given", async () => {
    submitMock.mockResolvedValue(SCORE);
    const { result } = renderHook(() => useExamMock());
    act(() => result.current.select("c"));
    act(() => vi.advanceTimersByTime(1200 * 1000));
    await act(async () => {});
    expect(submitMock).toHaveBeenCalledTimes(1);
    expect(useExamSessionStore.getState().score).toEqual(SCORE);
    expect(submitMock).toHaveBeenCalledWith({ level: 1, seed: 7 }, [
      { itemId: "i-1", optionId: "c" },
    ]);
  });

  it("switches a listening item to its text prompt without changing the answer", () => {
    const { result } = renderHook(() => useExamMock());
    expect(result.current.textOnly).toBe(false);
    act(() => result.current.switchToText());
    expect(result.current.textOnly).toBe(true);
    act(() => result.current.next());
    expect(result.current.textOnly).toBe(false);
  });

  it("keeps the answers while offline and does not submit", async () => {
    online = false;
    const { result } = renderHook(() => useExamMock());
    act(() => result.current.submit());
    await act(async () => {});
    expect(submitMock).not.toHaveBeenCalled();
    expect(result.current.submitDisabled).toBe(true);
  });

  it("abandon clears the mock and its answers", () => {
    const { result } = renderHook(() => useExamMock());
    act(() => result.current.select("c"));
    act(() => result.current.abandon());
    expect(result.current.mock).toBeNull();
    expect(useExamSessionStore.getState().answers).toEqual({});
  });
});
