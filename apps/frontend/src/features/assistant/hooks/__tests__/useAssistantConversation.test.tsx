/**
 * useAssistantConversation.test.tsx — Epic 43 / Story 43-08. The turn hook with the service boundary
 * faked: the POST and the SSE stream are injected, so the hook runs for real. Covers the happy path,
 * quota refusal, a stream error that keeps the partial text, retry after a stream error (a new turn with
 * its own POST and turnId), an offline stream that reconnects the same turn without a second POST, and a
 * send blocked while a turn is pending.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act, waitFor } from "@testing-library/react";
import type { TurnStreamHandlers } from "../../services/sseClient";

const mockStartTurn = vi.fn();
const mockStream = vi.fn();

vi.mock("../../services/assistantTurnService", () => ({
  startAssistantTurn: (...args: unknown[]) => mockStartTurn(...args),
}));

vi.mock("../../services/sseClient", () => ({
  streamTurnEvents: (...args: unknown[]) => mockStream(...args),
}));

import { useAssistantConversation, GUEST_TURN_LIMIT } from "../useAssistantConversation";

function typeAndSend(
  result: { current: ReturnType<typeof useAssistantConversation> },
  text: string,
) {
  act(() => result.current.setDraft(text));
  act(() => result.current.send());
}

describe("useAssistantConversation", () => {
  beforeEach(() => {
    mockStartTurn.mockReset();
    mockStream.mockReset();
  });

  it("starts empty with no pending turn", () => {
    const { result } = renderHook(() => useAssistantConversation({ sessionId: "s1" }));
    expect(result.current.phase).toBe("empty");
    expect(result.current.turns).toEqual([]);
    expect(result.current.pending).toBe(false);
    expect(GUEST_TURN_LIMIT).toBe(5);
  });

  it("streams tokens into the assistant turn and announces the reply once on done", async () => {
    mockStartTurn.mockResolvedValue({ turnId: "t1" });
    mockStream.mockImplementation(async (_turnId: string, handlers: TurnStreamHandlers) => {
      handlers.onToken({ turnId: "t1", text: "Say " });
      handlers.onToken({ turnId: "t1", text: "谢谢." });
      handlers.onDone({ turnId: "t1", usage: { inputTokens: 3, outputTokens: 4 } });
      return "done";
    });

    const { result } = renderHook(() => useAssistantConversation({ sessionId: "s1" }));
    typeAndSend(result, "thanks?");

    await waitFor(() => expect(result.current.phase).toBe("ready"));
    expect(mockStartTurn).toHaveBeenCalledWith({ sessionId: "s1", message: "thanks?" });
    expect(result.current.turns.map((t) => t.role)).toEqual(["user", "assistant"]);
    expect(result.current.turns[1]).toMatchObject({ text: "Say 谢谢.", complete: true });
    expect(result.current.announcement).toBe("Say 谢谢.");
    expect(result.current.turnsUsed).toBe(1);
    expect(result.current.pending).toBe(false);
  });

  it("maps a quota refusal to the quota phase and drops the placeholder", async () => {
    mockStartTurn.mockRejectedValue({ status: 429, code: "conversation_quota_exhausted" });
    const { result } = renderHook(() => useAssistantConversation({ sessionId: "s1" }));
    typeAndSend(result, "again");

    await waitFor(() => expect(result.current.phase).toBe("quota"));
    expect(result.current.turns.map((t) => t.role)).toEqual(["user"]);
    expect(mockStream).not.toHaveBeenCalled();
  });

  it("keeps the partial text when the model errors, and marks the turn failed", async () => {
    mockStartTurn.mockResolvedValue({ turnId: "t2" });
    mockStream.mockImplementation(async (_turnId: string, handlers: TurnStreamHandlers) => {
      handlers.onToken({ turnId: "t2", text: "Here is a" });
      handlers.onError({ code: "MODEL_FAILED", message: "Model unavailable" });
      return "error";
    });
    const { result } = renderHook(() => useAssistantConversation({ sessionId: "s1" }));
    typeAndSend(result, "radicals");

    await waitFor(() => expect(result.current.phase).toBe("error"));
    expect(result.current.errorMessage).toBe("Model unavailable");
    const reply = result.current.turns[1];
    expect(reply).toMatchObject({ text: "Here is a", failed: true });
  });

  it("retries after a server error event as a new turn with its own POST and turnId", async () => {
    mockStartTurn.mockResolvedValueOnce({ turnId: "t5" }).mockResolvedValueOnce({ turnId: "t6" });
    mockStream
      .mockImplementationOnce(async (_turnId: string, handlers: TurnStreamHandlers) => {
        handlers.onToken({ turnId: "t5", text: "Half" });
        handlers.onError({ code: "MODEL_FAILED", message: "Model unavailable" });
        return "error";
      })
      .mockImplementationOnce(async (_turnId: string, handlers: TurnStreamHandlers) => {
        handlers.onToken({ turnId: "t6", text: "Full reply." });
        handlers.onDone({ turnId: "t6", usage: { inputTokens: 1, outputTokens: 2 } });
        return "done";
      });

    const { result } = renderHook(() => useAssistantConversation({ sessionId: "s1" }));
    typeAndSend(result, "radicals");
    await waitFor(() => expect(result.current.phase).toBe("error"));

    act(() => result.current.retry());
    await waitFor(() => expect(result.current.phase).toBe("ready"));

    expect(mockStartTurn).toHaveBeenCalledTimes(2);
    expect(mockStartTurn.mock.calls[1][0]).toEqual({ sessionId: "s1", message: "radicals" });
    expect(mockStream.mock.calls[1][0]).toBe("t6");
    expect(result.current.turns.map((t) => t.role)).toEqual([
      "user",
      "assistant",
      "user",
      "assistant",
    ]);
    expect(result.current.turns[1]).toMatchObject({ text: "Half", failed: true });
    expect(result.current.turns[3]).toMatchObject({ text: "Full reply.", complete: true });
    expect(result.current.turnsUsed).toBe(2);
    expect(result.current.errorMessage).toBeNull();
  });

  it("reconnects the same turn on retry after the stream gave up, without a second POST", async () => {
    mockStartTurn.mockResolvedValue({ turnId: "t3" });
    mockStream
      .mockImplementationOnce(async (_turnId: string, handlers: TurnStreamHandlers) => {
        handlers.onToken({ turnId: "t3", text: "Par" });
        return "offline";
      })
      .mockImplementationOnce(async (_turnId: string, handlers: TurnStreamHandlers) => {
        handlers.onToken({ turnId: "t3", text: "Part" });
        handlers.onToken({ turnId: "t3", text: "ial reply." });
        handlers.onDone({ turnId: "t3", usage: { inputTokens: 1, outputTokens: 2 } });
        return "done";
      });

    const { result } = renderHook(() => useAssistantConversation({ sessionId: "s1" }));
    typeAndSend(result, "long answer");
    await waitFor(() => expect(result.current.phase).toBe("offline"));

    act(() => result.current.retry());
    await waitFor(() => expect(result.current.phase).toBe("ready"));

    expect(mockStartTurn).toHaveBeenCalledTimes(1);
    expect(mockStream).toHaveBeenCalledTimes(2);
    expect(mockStream.mock.calls[1][0]).toBe("t3");
    expect(result.current.turns[1]).toMatchObject({ text: "Partial reply.", complete: true });
  });

  it("ignores a second send while a turn is pending", async () => {
    mockStartTurn.mockResolvedValue({ turnId: "t4" });
    mockStream.mockImplementation(() => new Promise(() => {}));
    const { result } = renderHook(() => useAssistantConversation({ sessionId: "s1" }));
    typeAndSend(result, "first");
    await waitFor(() => expect(result.current.pending).toBe(true));

    act(() => result.current.setDraft("second"));
    act(() => result.current.send());
    expect(mockStartTurn).toHaveBeenCalledTimes(1);
    expect(result.current.turns.filter((t) => t.role === "user")).toHaveLength(1);
  });
});
