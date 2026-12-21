/**
 * useAssistantConversation.ts
 * Epic 43 / Story 43-08 — turn state for the assistant chat panel. State lives here, never in
 * `components/` (repo rule). The hook reaches the network only through the feature services:
 * `startAssistantTurn` (POST, once per turn) and `streamTurnEvents` (the reconnect-safe SSE client).
 *
 * Phase transitions:
 *   empty --send--> loading --first token--> streaming --done--> ready
 *   loading | streaming --error event--> error   (partial text kept; retry sends the message again as a
 *                                                new turn: a new user bubble, a new POST, a new turnId)
 *   loading --POST 429--> quota                  (no retry; the composer is disabled)
 *   loading | streaming --stream gave up--> offline (retry reconnects the same turn, no new POST)
 *
 * Quota is consumed once per turn, when the POST succeeds (43-03), so a reconnect never re-POSTs.
 * Token text is kept in the turn list only; `announcement` changes once per completed turn, which is
 * what the streaming live region reads. Per-token text is never announced.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { startAssistantTurn } from "../services/assistantTurnService";
import { streamTurnEvents, type TurnConnectionState } from "../services/sseClient";

/** Guest demo cap: turns per day (Epic 43 scope). Shown on the guest counter; the server enforces it. */
export const GUEST_TURN_LIMIT = 5;

/** Error code the server sends when the turn quota is spent (43-03). */
export const QUOTA_EXHAUSTED_CODE = "conversation_quota_exhausted";

export type AssistantRole = "user" | "assistant";

export interface AssistantTurn {
  id: string;
  role: AssistantRole;
  text: string;
  complete: boolean;
  failed: boolean;
}

export type AssistantPhase =
  "empty" | "loading" | "streaming" | "ready" | "error" | "offline" | "quota";

export interface UseAssistantConversationOptions {
  sessionId: string;
}

export interface UseAssistantConversationResult {
  turns: AssistantTurn[];
  phase: AssistantPhase;
  pending: boolean;
  errorMessage: string | null;
  announcement: string | null;
  connection: TurnConnectionState;
  draft: string;
  turnsUsed: number;
  setDraft: (value: string) => void;
  send: () => void;
  retry: () => void;
}

/**
 * What retry() can resume: `start` (the POST failed, re-POST the message), `stream` (the stream gave up,
 * reconnect the same turn without a POST), `replay` (the server sent an error event, send the message
 * again as a new turn).
 */
type Failure =
  | { kind: "start"; message: string }
  | { kind: "stream"; turnId: string; assistantId: string; message: string }
  | { kind: "replay"; message: string };

interface ErrorLike {
  status?: number;
  code?: string;
  message?: string;
}

let idCounter = 0;

function nextId(prefix: string): string {
  idCounter += 1;
  return `${prefix}-${idCounter}`;
}

function asErrorLike(error: unknown): ErrorLike {
  return typeof error === "object" && error !== null ? (error as ErrorLike) : {};
}

/** A turn refused for quota: HTTP 429 or the quota code in the body. */
function isQuotaRefusal(error: unknown): boolean {
  const normalized = asErrorLike(error);
  return normalized.status === 429 || normalized.code === QUOTA_EXHAUSTED_CODE;
}

/** A network failure with no HTTP status: the browser is offline or the connection was lost. */
export function isOfflineFailure(error: unknown): boolean {
  const normalized = asErrorLike(error);
  const offlineBrowser = typeof navigator !== "undefined" && navigator.onLine === false;
  const networkFailure =
    normalized.status === undefined &&
    (normalized.code === "ERR_NETWORK" || normalized.code === "ECONNABORTED");
  return offlineBrowser || networkFailure;
}

function messageOf(error: unknown, fallback: string): string {
  const message = asErrorLike(error).message;
  return typeof message === "string" && message !== "" ? message : fallback;
}

export function useAssistantConversation({
  sessionId,
}: UseAssistantConversationOptions): UseAssistantConversationResult {
  const [turns, setTurns] = useState<AssistantTurn[]>([]);
  const [phase, setPhase] = useState<AssistantPhase>("empty");
  const [pending, setPending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState<string | null>(null);
  const [connection, setConnection] = useState<TurnConnectionState>("connected");
  const [draft, setDraft] = useState("");

  const busyRef = useRef(false);
  const failureRef = useRef<Failure | null>(null);
  const controllerRef = useRef<AbortController | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      controllerRef.current?.abort();
    };
  }, []);

  const updateAssistant = useCallback((assistantId: string, patch: Partial<AssistantTurn>) => {
    setTurns((prev) =>
      prev.map((turn) => (turn.id === assistantId ? { ...turn, ...patch } : turn)),
    );
  }, []);

  const finish = useCallback(() => {
    busyRef.current = false;
    setPending(false);
  }, []);

  /** Reads one turn's event stream into the placeholder assistant turn. */
  const streamTurn = useCallback(
    async (turnId: string, assistantId: string, message: string) => {
      const controller = new AbortController();
      controllerRef.current = controller;
      let accumulated = "";
      setPhase("loading");
      setTurns((prev) =>
        prev.map((turn) => (turn.id === assistantId ? { ...turn, text: "", failed: false } : turn)),
      );

      const outcome = await streamTurnEvents(
        turnId,
        {
          onToken: ({ text }) => {
            accumulated += text;
            if (mountedRef.current) {
              updateAssistant(assistantId, { text: accumulated });
              setPhase("streaming");
            }
          },
          onDone: () => {
            if (!mountedRef.current) return;
            updateAssistant(assistantId, { text: accumulated, complete: true, failed: false });
            failureRef.current = null;
            setAnnouncement(accumulated);
            setErrorMessage(null);
            setPhase("ready");
            finish();
          },
          onError: ({ code, message: serverMessage }) => {
            if (!mountedRef.current) return;
            updateAssistant(assistantId, { text: accumulated, failed: true });
            failureRef.current = null;
            finish();
            if (code === QUOTA_EXHAUSTED_CODE) {
              setPhase("quota");
              setErrorMessage(null);
            } else {
              // Retry re-sends the same user message as a new turn (see retry()).
              failureRef.current = { kind: "replay", message };
              setErrorMessage(serverMessage);
              setPhase("error");
            }
          },
          onConnectionState: (state) => {
            if (mountedRef.current) setConnection(state);
          },
        },
        { signal: controller.signal },
      );

      if (!mountedRef.current || outcome === "aborted") return;
      if (outcome === "offline") {
        updateAssistant(assistantId, { text: accumulated, failed: true });
        failureRef.current = { kind: "stream", turnId, assistantId, message };
        setErrorMessage(null);
        setPhase("offline");
        finish();
      }
    },
    [finish, updateAssistant],
  );

  /** Starts a turn (POST, once) and then streams it. */
  const beginTurn = useCallback(
    async (message: string) => {
      const assistantId = nextId("assistant");
      setTurns((prev) => [
        ...prev,
        { id: assistantId, role: "assistant", text: "", complete: false, failed: false },
      ]);
      setPhase("loading");
      setErrorMessage(null);

      let turnId: string;
      try {
        ({ turnId } = await startAssistantTurn({ sessionId, message }));
      } catch (error) {
        if (!mountedRef.current) return;
        setTurns((prev) => prev.filter((turn) => turn.id !== assistantId));
        finish();
        if (isQuotaRefusal(error)) {
          failureRef.current = null;
          setPhase("quota");
        } else if (isOfflineFailure(error)) {
          failureRef.current = { kind: "start", message };
          setPhase("offline");
        } else {
          failureRef.current = { kind: "start", message };
          setErrorMessage(messageOf(error, "The assistant could not start this reply."));
          setPhase("error");
        }
        return;
      }
      if (!mountedRef.current) return;
      await streamTurn(turnId, assistantId, message);
    },
    [finish, sessionId, streamTurn],
  );

  const send = useCallback(() => {
    const message = draft.trim();
    if (message === "" || busyRef.current || phase === "quota") return;
    busyRef.current = true;
    setPending(true);
    setDraft("");
    setAnnouncement(null);
    setTurns((prev) => [
      ...prev,
      { id: nextId("user"), role: "user", text: message, complete: true, failed: false },
    ]);
    void beginTurn(message);
  }, [beginTurn, draft, phase]);

  const retry = useCallback(() => {
    const failure = failureRef.current;
    if (!failure || busyRef.current) return;
    busyRef.current = true;
    setPending(true);
    setErrorMessage(null);
    if (failure.kind === "start") {
      void beginTurn(failure.message);
      return;
    }
    if (failure.kind === "replay") {
      // A new turn: its own user bubble, its own POST (quota is consumed there), its own turnId.
      failureRef.current = null;
      setAnnouncement(null);
      setTurns((prev) => [
        ...prev,
        { id: nextId("user"), role: "user", text: failure.message, complete: true, failed: false },
      ]);
      void beginTurn(failure.message);
      return;
    }
    void streamTurn(failure.turnId, failure.assistantId, failure.message);
  }, [beginTurn, streamTurn]);

  useEffect(() => {
    if (turns.length === 0) setPhase("empty");
  }, [turns.length]);

  return {
    turns,
    phase,
    pending,
    errorMessage,
    announcement,
    connection,
    draft,
    turnsUsed: turns.filter((turn) => turn.role === "user").length,
    setDraft,
    send,
    retry,
  };
}
