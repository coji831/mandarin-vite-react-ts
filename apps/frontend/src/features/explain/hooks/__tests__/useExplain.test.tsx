/**
 * useExplain.test.tsx — Epic 42 / Story 42-7. State transitions of the Explain hook:
 * collapsed default, loading, populated (truncated), candidates, empty, quota_exhausted (HTTP 200), 503 error,
 * network offline, retry, candidate choice, report-a-mistake (auth only), feedback submit.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act, waitFor } from "@testing-library/react";
import type { ExplainResponse } from "@mandarin/shared-types";
import { useExplain, classifyExplainError } from "../useExplain";

const mockFetchExplain = vi.fn();
const mockSubmitFeedback = vi.fn();

vi.mock("../../services/explainService", () => ({
  fetchExplain: (...args: unknown[]) => mockFetchExplain(...args),
  submitExplainFeedback: (...args: unknown[]) => mockSubmitFeedback(...args),
}));

const SUBJECT = { contentId: "我们", kind: "word", level: 1 };

function httpError(status: number) {
  return { message: "x", status, code: undefined };
}

const QUOTA: ExplainResponse = { status: "quota_exhausted" };

const OK: ExplainResponse = {
  status: "ok",
  source: "generated",
  body: "we / us",
  truncated: false,
  explainId: "exp-1",
};

describe("useExplain", () => {
  beforeEach(() => {
    mockFetchExplain.mockReset();
    mockSubmitFeedback.mockReset();
  });

  it("starts collapsed and idle without calling the API", () => {
    const { result } = renderHook(() => useExplain(SUBJECT, { isGuest: false }));
    expect(result.current.expanded).toBe(false);
    expect(result.current.phase).toBe("idle");
    expect(mockFetchExplain).not.toHaveBeenCalled();
  });

  it("opening loads and lands in populated with the body", async () => {
    mockFetchExplain.mockResolvedValue(OK);
    const { result } = renderHook(() => useExplain(SUBJECT, { isGuest: false }));
    act(() => result.current.toggle());
    expect(result.current.expanded).toBe(true);
    expect(result.current.phase).toBe("loading");
    await waitFor(() => expect(result.current.phase).toBe("populated"));
    expect(result.current.body).toBe("we / us");
    expect(result.current.truncated).toBe(false);
    expect(mockFetchExplain).toHaveBeenCalledWith(SUBJECT);
  });

  it("maps truncated responses and keeps the explain id", async () => {
    mockFetchExplain.mockResolvedValue({ ...OK, truncated: true });
    const { result } = renderHook(() => useExplain(SUBJECT, { isGuest: false }));
    act(() => result.current.toggle());
    await waitFor(() => expect(result.current.phase).toBe("populated"));
    expect(result.current.truncated).toBe(true);
    expect(result.current.canReport).toBe(true);
  });

  it("maps a candidates response to the candidates phase", async () => {
    const candidates = [{ contentId: "我", kind: "word", score: 0.6, matchedBy: "bm25" as const }];
    mockFetchExplain.mockResolvedValue({ status: "candidates", candidates });
    const { result } = renderHook(() => useExplain(SUBJECT, { isGuest: false }));
    act(() => result.current.toggle());
    await waitFor(() => expect(result.current.phase).toBe("candidates"));
    expect(result.current.candidates).toEqual(candidates);
    expect(result.current.canReport).toBe(false);
  });

  it("maps an empty response to the empty phase", async () => {
    mockFetchExplain.mockResolvedValue({ status: "empty" });
    const { result } = renderHook(() => useExplain(SUBJECT, { isGuest: false }));
    act(() => result.current.toggle());
    await waitFor(() => expect(result.current.phase).toBe("empty"));
  });

  it("maps a quota_exhausted body (HTTP 200) to quota-exhausted, not to empty", async () => {
    mockFetchExplain.mockResolvedValueOnce(QUOTA);
    const { result } = renderHook(() => useExplain(SUBJECT, { isGuest: false }));
    act(() => result.current.toggle());
    await waitFor(() => expect(result.current.phase).toBe("quota-exhausted"));
    expect(result.current.body).toBeUndefined();
    expect(result.current.canReport).toBe(false);
  });

  it("maps 503 to error", async () => {
    mockFetchExplain.mockRejectedValueOnce(httpError(503));
    const failed = renderHook(() => useExplain(SUBJECT, { isGuest: false }));
    act(() => failed.result.current.toggle());
    await waitFor(() => expect(failed.result.current.phase).toBe("error"));
  });

  it("does not treat an HTTP 429 as quota (the explain route never answers 429)", async () => {
    mockFetchExplain.mockRejectedValueOnce(httpError(429));
    const { result } = renderHook(() => useExplain(SUBJECT, { isGuest: false }));
    act(() => result.current.toggle());
    await waitFor(() => expect(result.current.phase).toBe("error"));
  });

  it("maps a network failure to offline and retry reloads it", async () => {
    mockFetchExplain.mockRejectedValueOnce({ message: "Network", code: "ERR_NETWORK" });
    const { result } = renderHook(() => useExplain(SUBJECT, { isGuest: false }));
    act(() => result.current.toggle());
    await waitFor(() => expect(result.current.phase).toBe("offline"));
    expect(result.current.canReport).toBe(false);
    act(() => result.current.openFeedback());
    expect(result.current.feedbackPhase).toBe("closed");

    mockFetchExplain.mockResolvedValueOnce(OK);
    act(() => result.current.retry());
    await waitFor(() => expect(result.current.phase).toBe("populated"));
    expect(mockFetchExplain).toHaveBeenCalledTimes(2);
  });

  it("does not auto-retry quota-exhausted on reopen", async () => {
    mockFetchExplain.mockResolvedValueOnce(QUOTA);
    const { result } = renderHook(() => useExplain(SUBJECT, { isGuest: false }));
    act(() => result.current.toggle());
    await waitFor(() => expect(result.current.phase).toBe("quota-exhausted"));
    act(() => result.current.toggle()); // collapse
    act(() => result.current.toggle()); // reopen
    expect(mockFetchExplain).toHaveBeenCalledTimes(1);
    expect(result.current.phase).toBe("quota-exhausted");
  });

  it("collapsing keeps a populated result without refetching", async () => {
    mockFetchExplain.mockResolvedValue(OK);
    const { result } = renderHook(() => useExplain(SUBJECT, { isGuest: false }));
    act(() => result.current.toggle());
    await waitFor(() => expect(result.current.phase).toBe("populated"));
    act(() => result.current.toggle());
    act(() => result.current.toggle());
    expect(mockFetchExplain).toHaveBeenCalledTimes(1);
    expect(result.current.phase).toBe("populated");
  });

  it("choosing a candidate explains that candidate at the same level", async () => {
    mockFetchExplain.mockResolvedValueOnce({
      status: "candidates",
      candidates: [{ contentId: "我", kind: "word", score: 0.6, matchedBy: "bm25" }],
    });
    const { result } = renderHook(() => useExplain(SUBJECT, { isGuest: false }));
    act(() => result.current.toggle());
    await waitFor(() => expect(result.current.phase).toBe("candidates"));

    mockFetchExplain.mockResolvedValueOnce({ ...OK, body: "I / me" });
    act(() => result.current.chooseCandidate(result.current.candidates[0]));
    await waitFor(() => expect(result.current.phase).toBe("populated"));
    expect(mockFetchExplain).toHaveBeenLastCalledWith({ contentId: "我", kind: "word", level: 1 });
    expect(result.current.body).toBe("I / me");
  });

  it("guests cannot report and cannot open feedback", async () => {
    mockFetchExplain.mockResolvedValue(OK);
    const { result } = renderHook(() => useExplain(SUBJECT, { isGuest: true }));
    act(() => result.current.toggle());
    await waitFor(() => expect(result.current.phase).toBe("populated"));
    expect(result.current.canReport).toBe(false);
    act(() => result.current.openFeedback());
    expect(result.current.feedbackPhase).toBe("closed");
  });

  it("authenticated users submit feedback with the trimmed note and reach sent", async () => {
    mockFetchExplain.mockResolvedValue(OK);
    mockSubmitFeedback.mockResolvedValue({ accepted: true });
    const { result } = renderHook(() => useExplain(SUBJECT, { isGuest: false }));
    act(() => result.current.toggle());
    await waitFor(() => expect(result.current.phase).toBe("populated"));

    act(() => result.current.openFeedback());
    expect(result.current.feedbackPhase).toBe("open");
    act(() => result.current.setFeedbackNote("  wrong gloss  "));
    await act(async () => {
      await result.current.submitFeedback();
    });
    expect(mockSubmitFeedback).toHaveBeenCalledWith({ explainId: "exp-1", note: "wrong gloss" });
    expect(result.current.feedbackPhase).toBe("sent");
  });

  it("omits an empty note and reaches failed when the feedback call rejects", async () => {
    mockFetchExplain.mockResolvedValue(OK);
    mockSubmitFeedback.mockRejectedValue(httpError(500));
    const { result } = renderHook(() => useExplain(SUBJECT, { isGuest: false }));
    act(() => result.current.toggle());
    await waitFor(() => expect(result.current.phase).toBe("populated"));
    act(() => result.current.openFeedback());
    await act(async () => {
      await result.current.submitFeedback();
    });
    expect(mockSubmitFeedback).toHaveBeenCalledWith({ explainId: "exp-1" });
    expect(result.current.feedbackPhase).toBe("failed");
  });

  it("a new subject resets the state and collapses", async () => {
    mockFetchExplain.mockResolvedValue(OK);
    const { result, rerender } = renderHook(
      (subject: typeof SUBJECT) => useExplain(subject, { isGuest: false }),
      { initialProps: SUBJECT },
    );
    act(() => result.current.toggle());
    await waitFor(() => expect(result.current.phase).toBe("populated"));
    rerender({ contentId: "好", kind: "word", level: 1 });
    expect(result.current.expanded).toBe(false);
    expect(result.current.phase).toBe("idle");
  });
});

describe("classifyExplainError", () => {
  it("maps a status-less network code to offline and anything else, 429 included, to error", () => {
    expect(classifyExplainError({ status: 429 })).toBe("error");
    expect(classifyExplainError({ code: "ERR_NETWORK" })).toBe("offline");
    expect(classifyExplainError({ status: 503 })).toBe("error");
    expect(classifyExplainError(undefined)).toBe("error");
  });
});
