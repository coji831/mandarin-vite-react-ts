/**
 * sseClient.ts
 * Epic 43 / Story 43-07 — reconnect-safe client for one assistant turn stream.
 *
 * Reads `GET /v1/assistant/turns/:turnId/events` (text/event-stream) with fetch, not EventSource:
 * EventSource cannot send a `Last-Event-ID` header on a reconnect it starts itself, and the server
 * resumes from that header (43-01). Named events: `token {turnId, text}`, `done {turnId, usage}` and
 * `error {code, message}`. `done` and `error` are terminal.
 *
 * The client never POSTs. The turn id is the key: quota is consumed once, when the turn starts (43-03),
 * so a reconnect only re-reads the stream. Events with an id at or below the last id received are
 * dropped, so a replay never duplicates a token. After `maxRetries` consecutive failed connections with
 * no progress, the client gives up and reports `offline`; the caller shows the retry state.
 */
import { ROUTE_PATTERNS } from "@mandarin/shared-constants";
import { API_CONFIG } from "config";

/** Data of the `token` event. */
export interface TurnTokenEvent {
  turnId: string;
  text: string;
}

/** Token usage reported on `done`. */
export interface TurnUsage {
  inputTokens: number;
  outputTokens: number;
}

/** Data of the `done` event (terminal). */
export interface TurnDoneEvent {
  turnId: string;
  usage: TurnUsage;
}

/** Data of the `error` event (terminal). The stream error envelope is `{code, message}`. */
export interface TurnErrorEvent {
  code: string;
  message: string;
}

/** Connection state the caller renders: a banner while reconnecting, a retry control when offline. */
export type TurnConnectionState = "connected" | "reconnecting" | "offline";

/** How a stream ended. `offline` means the client gave up; `aborted` means the caller cancelled. */
export type TurnStreamOutcome = "done" | "error" | "offline" | "aborted";

/** Callbacks the caller supplies. Token callbacks run in stream order and never repeat an id. */
export interface TurnStreamHandlers {
  onToken: (event: TurnTokenEvent) => void;
  onDone: (event: TurnDoneEvent) => void;
  onError: (event: TurnErrorEvent) => void;
  onConnectionState?: (state: TurnConnectionState) => void;
}

/** The subset of a fetch Response the client reads. Injected in tests. */
export interface SseFetchResponse {
  ok: boolean;
  status: number;
  body: ReadableStream<Uint8Array> | null;
  text: () => Promise<string>;
}

/** The subset of fetch the client calls. Injected in tests. */
export type SseFetch = (
  url: string,
  init: {
    method: "GET";
    headers: Record<string, string>;
    credentials: RequestCredentials;
    signal?: AbortSignal;
  },
) => Promise<SseFetchResponse>;

/** Options for one stream. Every collaborator defaults to the real one. */
export interface TurnStreamOptions {
  baseUrl?: string;
  fetch?: SseFetch;
  wait?: (ms: number) => Promise<void>;
  maxRetries?: number;
  signal?: AbortSignal;
}

/** Consecutive failed connections tolerated before the client reports `offline`. */
const SSE_MAX_RETRIES = 5;

/** Base reconnect delay in milliseconds; doubles per consecutive failure. */
export const SSE_RETRY_BASE_MS = 500;

/** Upper bound on a reconnect delay in milliseconds. */
export const SSE_RETRY_MAX_MS = 8000;

/** Reconnect delay for the nth consecutive failure (1-based), capped at SSE_RETRY_MAX_MS. */
export function reconnectDelayMs(failure: number): number {
  return Math.min(SSE_RETRY_BASE_MS * 2 ** (failure - 1), SSE_RETRY_MAX_MS);
}

interface StreamState {
  cursor: number;
  progressed: boolean;
}

interface SseFrame {
  name: string;
  data: string;
  id: string | undefined;
}

type FrameResult = "done" | "error" | undefined;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isTokenEvent(value: unknown): value is TurnTokenEvent {
  return isRecord(value) && typeof value.turnId === "string" && typeof value.text === "string";
}

function isUsage(value: unknown): value is TurnUsage {
  return (
    isRecord(value) &&
    typeof value.inputTokens === "number" &&
    typeof value.outputTokens === "number"
  );
}

function isDoneEvent(value: unknown): value is TurnDoneEvent {
  return isRecord(value) && typeof value.turnId === "string" && isUsage(value.usage);
}

function isErrorEvent(value: unknown): value is TurnErrorEvent {
  return isRecord(value) && typeof value.code === "string" && typeof value.message === "string";
}

function parseJson(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
}

function isRetryableStatus(status: number): boolean {
  return status === 429 || status >= 500;
}

/** Reads the `{code, message}` body of a refused stream request, with a generic fallback. */
async function readRefusal(res: SseFetchResponse): Promise<TurnErrorEvent> {
  const parsed = parseJson(await res.text().catch(() => ""));
  if (isErrorEvent(parsed)) return parsed;
  return {
    code: "STREAM_REFUSED",
    message: `Failed to stream turn events: HTTP ${res.status}`,
  };
}

/**
 * Dispatches one complete SSE frame. Returns the terminal outcome when the frame is `done` or `error`.
 * A frame whose id is at or below the cursor is a replay of an event already delivered, so it is skipped.
 */
function dispatchFrame(
  frame: SseFrame,
  state: StreamState,
  handlers: TurnStreamHandlers,
): FrameResult {
  if (frame.name === "" && frame.data === "") return undefined;
  const seq = frame.id !== undefined && /^\d+$/.test(frame.id) ? Number(frame.id) : undefined;
  if (seq !== undefined && seq <= state.cursor) return undefined;

  state.progressed = true;
  if (seq !== undefined) state.cursor = seq;

  const payload = parseJson(frame.data);
  if (frame.name === "token" && isTokenEvent(payload)) {
    handlers.onToken(payload);
    return undefined;
  }
  if (frame.name === "done" && isDoneEvent(payload)) {
    handlers.onDone(payload);
    return "done";
  }
  if (frame.name === "error" && isErrorEvent(payload)) {
    handlers.onError(payload);
    return "error";
  }
  return undefined;
}

/** Splits a text/event-stream buffer into complete lines, keeping the trailing partial line. */
function takeLines(buffer: string): { lines: string[]; rest: string } {
  const parts = buffer.split("\n");
  const rest = parts.pop() ?? "";
  return { lines: parts.map((line) => line.replace(/\r$/, "")), rest };
}

/** Adds one SSE field line to the frame being built. Comment lines (leading colon) are ignored. */
function applyField(frame: SseFrame, line: string): void {
  if (line.startsWith(":")) return;
  const colon = line.indexOf(":");
  const field = colon === -1 ? line : line.slice(0, colon);
  const value = colon === -1 ? "" : line.slice(colon + 1).replace(/^ /, "");
  if (field === "event") frame.name = value;
  else if (field === "data") frame.data = frame.data === "" ? value : `${frame.data}\n${value}`;
  else if (field === "id") frame.id = value;
}

/** One connection: reads frames until a terminal event, the end of the body, or a refusal. */
async function readConnection(
  url: string,
  state: StreamState,
  handlers: TurnStreamHandlers,
  options: TurnStreamOptions,
  fetchFn: SseFetch,
): Promise<"done" | "error" | "dropped"> {
  const headers: Record<string, string> = { Accept: "text/event-stream" };
  if (state.cursor > 0) headers["Last-Event-ID"] = String(state.cursor);

  const res = await fetchFn(url, {
    method: "GET",
    headers,
    credentials: API_CONFIG.withCredentials ? "include" : "same-origin",
    signal: options.signal,
  });
  if (!res.ok) {
    if (isRetryableStatus(res.status)) return "dropped";
    handlers.onError(await readRefusal(res));
    return "error";
  }
  handlers.onConnectionState?.("connected");
  if (!res.body) return "dropped";

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let frame: SseFrame = { name: "", data: "", id: undefined };
  for (;;) {
    const chunk = await reader.read();
    if (chunk.done) return "dropped";
    buffer += decoder.decode(chunk.value, { stream: true });
    const taken = takeLines(buffer);
    buffer = taken.rest;
    for (const line of taken.lines) {
      if (line !== "") {
        applyField(frame, line);
        continue;
      }
      const outcome = dispatchFrame(frame, state, handlers);
      frame = { name: "", data: "", id: undefined };
      if (outcome !== undefined) {
        await reader.cancel().catch(() => undefined);
        return outcome;
      }
    }
  }
}

/**
 * Streams one turn's events to the handlers until a terminal event, a refusal, the caller's abort, or
 * giving up. Reconnects re-read the same turn with `Last-Event-ID`; they never re-POST it.
 */
export async function streamTurnEvents(
  turnId: string,
  handlers: TurnStreamHandlers,
  options: TurnStreamOptions = {},
): Promise<TurnStreamOutcome> {
  const baseUrl = options.baseUrl ?? API_CONFIG.baseURL;
  const url = `${baseUrl}${ROUTE_PATTERNS.assistantTurnEvents(turnId)}`;
  const fetchFn: SseFetch = options.fetch ?? ((input, init) => fetch(input, init));
  const wait =
    options.wait ?? ((ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)));
  const maxRetries = options.maxRetries ?? SSE_MAX_RETRIES;
  const state: StreamState = { cursor: 0, progressed: false };
  let failures = 0;

  for (;;) {
    if (options.signal?.aborted) return "aborted";
    state.progressed = false;
    let result: "done" | "error" | "dropped";
    try {
      result = await readConnection(url, state, handlers, options, fetchFn);
    } catch {
      if (options.signal?.aborted) return "aborted";
      result = "dropped";
    }
    if (result === "done" || result === "error") {
      return result;
    }
    if (options.signal?.aborted) return "aborted";

    failures = state.progressed ? 1 : failures + 1;
    if (failures > maxRetries) {
      handlers.onConnectionState?.("offline");
      return "offline";
    }
    handlers.onConnectionState?.("reconnecting");
    await wait(reconnectDelayMs(failures));
  }
}
