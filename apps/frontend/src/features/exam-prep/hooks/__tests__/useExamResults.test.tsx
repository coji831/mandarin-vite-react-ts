/**
 * useExamResults.test.tsx — Epic 46 / Story 46-7; Epic 55 / Story 55-13. The session score is read with no request; a
 * signed-in learner's past sitting loads through the service; a guest never calls the sitting route; offline sends
 * nothing; an error reloads on retry.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { SCORE, SITTING } from "../../__fixtures__/examFixtures";
import { useExamSessionStore } from "../../stores";
import { useExamResults } from "../useExamResults";

const fetchSitting = vi.fn();
let online = true;
let authed = true;

vi.mock("../../services", () => ({
  fetchSitting: (...a: unknown[]) => fetchSitting(...a),
}));
vi.mock("features/auth", () => ({ useAuth: () => ({ isAuthenticated: authed }) }));
vi.mock("features/audio-first", () => ({ useOnlineStatus: () => online }));

beforeEach(() => {
  fetchSitting.mockReset();
  online = true;
  authed = true;
  useExamSessionStore.getState().reset();
  useExamSessionStore.setState({ score: SCORE });
});

describe("useExamResults", () => {
  it("reads the session score with no request, mapped to results", () => {
    const { result } = renderHook(() => useExamResults());
    expect(result.current.status).toBe("ready");
    expect(result.current.results?.correct).toBe(1);
    expect(result.current.results?.misses).toHaveLength(1);
    expect(fetchSitting).not.toHaveBeenCalled();
  });

  it("a signed-in learner loads a past sitting by its id", async () => {
    fetchSitting.mockResolvedValue(SITTING);
    const { result } = renderHook(() => useExamResults("s-1"));
    await waitFor(() => expect(result.current.status).toBe("ready"));
    expect(fetchSitting).toHaveBeenCalledWith("s-1");
    expect(result.current.results?.correct).toBe(32);
    expect(result.current.results?.passed).toBe(true);
  });

  it("a guest never calls the sitting route and sees no results", () => {
    authed = false;
    const { result } = renderHook(() => useExamResults("s-1"));
    expect(fetchSitting).not.toHaveBeenCalled();
    expect(result.current.results).toBeNull();
    expect(result.current.status).toBe("ready");
    expect(result.current.isGuest).toBe(true);
  });

  it("offline sends no request for a past sitting", () => {
    online = false;
    const { result } = renderHook(() => useExamResults("s-1"));
    expect(result.current.offline).toBe(true);
    expect(fetchSitting).not.toHaveBeenCalled();
  });

  it("an error is reported and retry reloads the sitting", async () => {
    fetchSitting.mockRejectedValueOnce(new Error("x")).mockResolvedValueOnce(SITTING);
    const { result } = renderHook(() => useExamResults("s-1"));
    await waitFor(() => expect(result.current.status).toBe("error"));
    act(() => result.current.retry());
    await waitFor(() => expect(result.current.status).toBe("ready"));
    expect(result.current.results?.correct).toBe(32);
  });

  it("has no results without a finished mock or a sitting id", () => {
    useExamSessionStore.getState().reset();
    const { result } = renderHook(() => useExamResults());
    expect(result.current.results).toBeNull();
  });
});
