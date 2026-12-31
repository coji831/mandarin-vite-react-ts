// @vitest-environment node
/**
 * sseClient.test.ts — Epic 43 / Story 43-07. Injected fetch and wait; no network, no real timers.
 * Covers token ordering, the done and error terminals, reconnect with Last-Event-ID without duplicate
 * tokens, giving up after the retry bound, a refused stream, abort, and the GET-only contract (no re-POST).
 */
import { describe, it, expect, vi } from "vitest";
import {
  reconnectDelayMs,
  streamTurnEvents,
  SSE_RETRY_MAX_MS,
  type SseFetch,
  type SseFetchResponse,
  type TurnConnectionState,
  type TurnStreamHandlers,
} from "../sseClient";

const TURN_ID = "0b6f7d2e-3c1a-4f5b-8e9d-112233445566";
const BASE = "http://test.local/api";

function streamOf(chunks: string[]): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  return new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(encoder.encode(chunk));
      controller.close();
    },
  });
}

function okResponse(chunks: string[]): SseFetchResponse {
  return { ok: true, status: 200, body: streamOf(chunks), text: async () => "" };
}

function frame(id: number, name: string, data: unknown): string {
  return `id: ${id}\nevent: ${name}\ndata: ${JSON.stringify(data)}\n\n`;
}

function makeHandlers() {
  const tokens: string[] = [];
  const states: TurnConnectionState[] = [];
  const handlers: TurnStreamHandlers = {
    onToken: (e) => tokens.push(e.text),
    onDone: vi.fn(),
    onError: vi.fn(),
    onConnectionState: (s) => states.push(s),
  };
  return { handlers, tokens, states };
}

describe("streamTurnEvents", () => {
  it("delivers tokens in order and stops at the done terminal", async () => {
    const fetch = vi
      .fn<SseFetch>()
      .mockResolvedValueOnce(
        okResponse([
          frame(1, "token", { turnId: TURN_ID, text: "我" }),
          frame(2, "token", { turnId: TURN_ID, text: "们" }),
          frame(3, "done", { turnId: TURN_ID, usage: { inputTokens: 4, outputTokens: 2 } }),
        ]),
      );
    const { handlers, tokens } = makeHandlers();

    const outcome = await streamTurnEvents(TURN_ID, handlers, { baseUrl: BASE, fetch });

    expect(outcome).toBe("done");
    expect(tokens).toEqual(["我", "们"]);
    expect(handlers.onDone).toHaveBeenCalledWith({
      turnId: TURN_ID,
      usage: { inputTokens: 4, outputTokens: 2 },
    });
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("reports a named error event as terminal and keeps the code and message", async () => {
    const fetch = vi
      .fn<SseFetch>()
      .mockResolvedValueOnce(
        okResponse([
          frame(1, "token", { turnId: TURN_ID, text: "part" }),
          frame(2, "error", { code: "model_failed", message: "Failed to generate reply" }),
        ]),
      );
    const { handlers, tokens } = makeHandlers();

    const outcome = await streamTurnEvents(TURN_ID, handlers, { baseUrl: BASE, fetch });

    expect(outcome).toBe("error");
    expect(tokens).toEqual(["part"]);
    expect(handlers.onError).toHaveBeenCalledWith({
      code: "model_failed",
      message: "Failed to generate reply",
    });
    expect(handlers.onDone).not.toHaveBeenCalled();
  });

  it("reconnects with Last-Event-ID and does not duplicate replayed tokens", async () => {
    const fetch = vi
      .fn<SseFetch>()
      .mockResolvedValueOnce(
        okResponse([
          frame(1, "token", { turnId: TURN_ID, text: "a" }),
          frame(2, "token", { turnId: TURN_ID, text: "b" }),
        ]),
      )
      .mockResolvedValueOnce(
        okResponse([
          frame(2, "token", { turnId: TURN_ID, text: "b" }),
          frame(3, "token", { turnId: TURN_ID, text: "c" }),
          frame(4, "done", { turnId: TURN_ID, usage: { inputTokens: 1, outputTokens: 3 } }),
        ]),
      );
    const { handlers, tokens, states } = makeHandlers();
    const wait = vi.fn<(ms: number) => Promise<void>>(async () => undefined);

    const outcome = await streamTurnEvents(TURN_ID, handlers, { baseUrl: BASE, fetch, wait });

    expect(outcome).toBe("done");
    expect(tokens).toEqual(["a", "b", "c"]);
    expect(fetch.mock.calls[0][1].headers["Last-Event-ID"]).toBeUndefined();
    expect(fetch.mock.calls[1][1].headers["Last-Event-ID"]).toBe("2");
    expect(states).toEqual(["connected", "reconnecting", "connected"]);
    expect(wait).toHaveBeenCalledWith(reconnectDelayMs(1));
  });

  it("never re-POSTs the turn: every connection is a GET on the events route", async () => {
    const fetch = vi
      .fn<SseFetch>()
      .mockRejectedValueOnce(new TypeError("network down"))
      .mockResolvedValueOnce(
        okResponse([
          frame(1, "done", { turnId: TURN_ID, usage: { inputTokens: 0, outputTokens: 0 } }),
        ]),
      );
    const { handlers } = makeHandlers();

    const outcome = await streamTurnEvents(TURN_ID, handlers, {
      baseUrl: BASE,
      fetch,
      wait: async () => undefined,
    });

    expect(outcome).toBe("done");
    for (const call of fetch.mock.calls) {
      expect(call[0]).toBe(`${BASE}/v1/assistant/turns/${TURN_ID}/events`);
      expect(call[1].method).toBe("GET");
    }
  });

  it("gives up after maxRetries failed connections and reports offline", async () => {
    const fetch = vi.fn<SseFetch>().mockRejectedValue(new TypeError("network down"));
    const { handlers, states } = makeHandlers();
    const wait = vi.fn<(ms: number) => Promise<void>>(async () => undefined);

    const outcome = await streamTurnEvents(TURN_ID, handlers, {
      baseUrl: BASE,
      fetch,
      wait,
      maxRetries: 2,
    });

    expect(outcome).toBe("offline");
    expect(fetch).toHaveBeenCalledTimes(3);
    expect(wait.mock.calls.map((c) => c[0])).toEqual([reconnectDelayMs(1), reconnectDelayMs(2)]);
    expect(states).toEqual(["reconnecting", "reconnecting", "offline"]);
  });

  it("treats a 5xx refusal as a drop and a 404 as a terminal error with the server code", async () => {
    const fetch = vi
      .fn<SseFetch>()
      .mockResolvedValueOnce({ ok: false, status: 503, body: null, text: async () => "" })
      .mockResolvedValueOnce({
        ok: false,
        status: 404,
        body: null,
        text: async () =>
          JSON.stringify({ code: "NOT_FOUND", message: "Failed to stream turn events" }),
      });
    const { handlers } = makeHandlers();

    const outcome = await streamTurnEvents(TURN_ID, handlers, {
      baseUrl: BASE,
      fetch,
      wait: async () => undefined,
    });

    expect(outcome).toBe("error");
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(handlers.onError).toHaveBeenCalledWith({
      code: "NOT_FOUND",
      message: "Failed to stream turn events",
    });
  });

  it("returns aborted without connecting when the caller has already cancelled", async () => {
    const fetch = vi.fn<SseFetch>();
    const { handlers } = makeHandlers();
    const controller = new AbortController();
    controller.abort();

    const outcome = await streamTurnEvents(TURN_ID, handlers, {
      baseUrl: BASE,
      fetch,
      signal: controller.signal,
    });

    expect(outcome).toBe("aborted");
    expect(fetch).not.toHaveBeenCalled();
  });

  it("caps the reconnect delay", () => {
    expect(reconnectDelayMs(1)).toBeLessThan(reconnectDelayMs(2));
    expect(reconnectDelayMs(50)).toBe(SSE_RETRY_MAX_MS);
  });
});
