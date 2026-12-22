/**
 * useExamResults.test.tsx — Epic 46 / Story 46-7. A user loads history and prediction; a guest loads only the
 * prediction (sent the session attempts) and never calls history; offline sends nothing; an error retries.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { HISTORY, PREDICTION, SCORE } from "../../__fixtures__/examFixtures";
import { useExamSessionStore } from "../../stores";
import { useExamResults } from "../useExamResults";

const fetchAttempts = vi.fn();
const fetchPrediction = vi.fn();
let online = true;
let authed = true;

vi.mock("../../services", () => ({
  fetchAttempts: () => fetchAttempts(),
  fetchPrediction: (...a: unknown[]) => fetchPrediction(...a),
}));
vi.mock("features/auth", () => ({ useAuth: () => ({ isAuthenticated: authed }) }));
vi.mock("features/audio-first", () => ({ useOnlineStatus: () => online }));

beforeEach(() => {
  fetchAttempts.mockReset();
  fetchPrediction.mockReset();
  online = true;
  authed = true;
  useExamSessionStore.setState({ guestAttempts: [] });
  useExamSessionStore.getState().reset();
  useExamSessionStore.setState({ score: SCORE });
});

describe("useExamResults", () => {
  it("a user loads history and prediction", async () => {
    fetchAttempts.mockResolvedValue(HISTORY);
    fetchPrediction.mockResolvedValue(PREDICTION);
    const { result } = renderHook(() => useExamResults());
    await waitFor(() => expect(result.current.historyStatus).toBe("ready"));
    expect(result.current.history).toEqual(HISTORY);
    expect(result.current.predictionStatus).toBe("ready");
    expect(result.current.isGuest).toBe(false);
    expect(fetchPrediction).toHaveBeenCalledWith(1, undefined);
  });

  it("a guest loads only the prediction, sent the session attempts", async () => {
    authed = false;
    useExamSessionStore.setState({
      guestAttempts: [{ part: "reading", score: 1, total: 2, completedAt: "2026-12-22T00:00:00Z" }],
    });
    fetchPrediction.mockResolvedValue(PREDICTION);
    const { result } = renderHook(() => useExamResults());
    await waitFor(() => expect(result.current.predictionStatus).toBe("ready"));
    expect(fetchAttempts).not.toHaveBeenCalled();
    expect(fetchPrediction).toHaveBeenCalledWith(1, [
      { part: "reading", score: 1, total: 2, completedAt: "2026-12-22T00:00:00Z" },
    ]);
    expect(result.current.isGuest).toBe(true);
  });

  it("offline sends nothing", () => {
    online = false;
    const { result } = renderHook(() => useExamResults());
    expect(result.current.offline).toBe(true);
    expect(fetchAttempts).not.toHaveBeenCalled();
    expect(fetchPrediction).not.toHaveBeenCalled();
  });

  it("an error is reported and retry reloads", async () => {
    fetchAttempts.mockRejectedValueOnce(new Error("x")).mockResolvedValueOnce(HISTORY);
    fetchPrediction.mockRejectedValueOnce(new Error("x")).mockResolvedValueOnce(PREDICTION);
    const { result } = renderHook(() => useExamResults());
    await waitFor(() => expect(result.current.historyStatus).toBe("error"));
    expect(result.current.predictionStatus).toBe("error");
    act(() => result.current.retry());
    await waitFor(() => expect(result.current.historyStatus).toBe("ready"));
    expect(result.current.predictionStatus).toBe("ready");
  });

  it("has no score without a finished mock", () => {
    useExamSessionStore.getState().reset();
    const { result } = renderHook(() => useExamResults());
    expect(result.current.score).toBeNull();
  });
});
