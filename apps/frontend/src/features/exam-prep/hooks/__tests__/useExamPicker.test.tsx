/**
 * useExamPicker.test.tsx — Epic 46 / Story 46-7. Picker states: idle, loading, success (mock stored, callback runs),
 * empty (404 and zero items), error (retry repeats), offline (no request sent).
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { MOCK } from "../../__fixtures__/examFixtures";
import { useExamSessionStore } from "../../stores";
import { useExamPicker } from "../useExamPicker";

const startMock = vi.fn();
let online = true;
const noop = () => undefined;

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

describe("useExamPicker", () => {
  it("lists the authored parts and starts idle", () => {
    const { result } = renderHook(() => useExamPicker(noop));
    expect(result.current.parts).toEqual(["listening", "reading"]);
    expect(result.current.status).toBe("idle");
  });

  it("success stores the mock and calls onStarted", async () => {
    startMock.mockResolvedValue(MOCK);
    const onStarted = vi.fn();
    const { result } = renderHook(() => useExamPicker(onStarted));
    await act(async () => result.current.start("reading"));
    expect(onStarted).toHaveBeenCalledTimes(1);
    expect(startMock).toHaveBeenCalledWith(1, "reading");
    expect(useExamSessionStore.getState().mock).toEqual(MOCK);
  });

  it("shows loading while the request is in flight", async () => {
    let resolve: (m: typeof MOCK) => void = () => undefined;
    startMock.mockReturnValue(new Promise((r) => (resolve = r)));
    const { result } = renderHook(() => useExamPicker(noop));
    act(() => {
      void result.current.start("reading");
    });
    expect(result.current.status).toBe("loading");
    await act(async () => resolve(MOCK));
  });

  it("404 and an empty mock are the empty state", async () => {
    startMock.mockRejectedValueOnce({ status: 404 });
    const { result } = renderHook(() => useExamPicker(noop));
    await act(async () => result.current.start("listening"));
    expect(result.current.status).toBe("empty");
    startMock.mockResolvedValueOnce({ ...MOCK, items: [] });
    await act(async () => result.current.start("listening"));
    expect(result.current.status).toBe("empty");
  });

  it("any other failure is error, and a retry can succeed", async () => {
    startMock.mockRejectedValueOnce({ status: 500 }).mockResolvedValueOnce(MOCK);
    const onStarted = vi.fn();
    const { result } = renderHook(() => useExamPicker(onStarted));
    await act(async () => result.current.start("reading"));
    expect(result.current.status).toBe("error");
    expect(result.current.lastPart).toBe("reading");
    await act(async () => result.current.start("reading"));
    expect(onStarted).toHaveBeenCalledTimes(1);
  });

  it("offline sends no request", async () => {
    online = false;
    const { result } = renderHook(() => useExamPicker(noop));
    await act(async () => result.current.start("reading"));
    expect(result.current.status).toBe("offline");
    expect(startMock).not.toHaveBeenCalled();
  });
});
