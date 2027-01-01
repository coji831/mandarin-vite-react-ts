/**
 * useExamIntro.test.tsx — Epic 55 / Story 55-12. Begin starts the whole mock (level only), stores it, and runs
 * onStarted; offline sends nothing; a 404 is the empty state; any other failure is the error state.
 * The service and the connection are faked at their boundaries.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { MOCK } from "../../__fixtures__/examFixtures";
import { useExamSessionStore } from "../../stores";
import { useExamIntro } from "../useExamIntro";

const startMock = vi.fn();
let online = true;

vi.mock("../../services", () => ({
  startMock: (...a: unknown[]) => startMock(...a),
  isNotFound: (e: unknown) => (e as { status?: number })?.status === 404,
}));
vi.mock("features/audio-first", () => ({ useOnlineStatus: () => online }));

beforeEach(() => {
  startMock.mockReset();
  online = true;
  useExamSessionStore.getState().reset();
});

describe("useExamIntro", () => {
  it("starts the whole mock for level 1, stores it, and runs onStarted", async () => {
    startMock.mockResolvedValue(MOCK);
    const onStarted = vi.fn();
    const { result } = renderHook(() => useExamIntro(onStarted));
    await act(async () => result.current.begin());
    expect(startMock).toHaveBeenCalledWith(1);
    expect(useExamSessionStore.getState().mock).toEqual(MOCK);
    expect(onStarted).toHaveBeenCalledTimes(1);
  });

  it("sends nothing while offline", async () => {
    online = false;
    const { result } = renderHook(() => useExamIntro(vi.fn()));
    await act(async () => result.current.begin());
    expect(startMock).not.toHaveBeenCalled();
    expect(result.current.status).toBe("offline");
  });

  it("a 404 is the empty state, and another failure is the error state", async () => {
    startMock.mockRejectedValueOnce({ status: 404 });
    const { result } = renderHook(() => useExamIntro(vi.fn()));
    await act(async () => result.current.begin());
    expect(result.current.status).toBe("empty");

    startMock.mockRejectedValueOnce({ status: 500 });
    await act(async () => result.current.begin());
    expect(result.current.status).toBe("error");
  });
});
