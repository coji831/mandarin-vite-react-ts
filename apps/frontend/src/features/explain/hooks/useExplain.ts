/**
 * useExplain.ts
 * Epic 42 / Story 42-7 — state for the Explain disclosure. State lives here, never in
 * `components/` (repo rule). The hook calls the explain API only through the feature service.
 *
 * Phase transitions:
 *   idle --toggle open--> loading --ok--> populated | candidates | empty
 *   (HTTP 200 body status 'quota_exhausted')  --> quota-exhausted (no retry on toggle)
 *                                  --503--> error      (toggle open retries)
 *                                  --network--> offline (toggle open retries)
 *   candidates --chooseCandidate--> loading (for the chosen subject)
 *   any phase --subject change--> idle (state resets, the new subject is the target)
 *
 * Report-a-mistake: only for a populated explanation with an `explainId`, and never for guests
 * (D4). Feedback phases: closed -> open -> submitting -> sent | failed.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import type {
  ExplainCandidate,
  ExplainRequest,
  ExplainResponse,
  NormalizedError,
} from "@mandarin/shared-types";
import { fetchExplain, submitExplainFeedback } from "../services/explainService";

/** The subject the slot explains (level-scaled, D6). */
export type ExplainSubject = ExplainRequest;

export type ExplainPhase =
  | "idle"
  | "loading"
  | "populated"
  | "empty"
  | "candidates"
  | "error"
  | "offline"
  | "quota-exhausted";

export type FeedbackPhase = "closed" | "open" | "submitting" | "sent" | "failed";

export interface UseExplainOptions {
  /** Guests see a disabled report affordance with a sign-in prompt (D4). */
  isGuest: boolean;
}

export interface UseExplainResult {
  expanded: boolean;
  phase: ExplainPhase;
  body: string | undefined;
  truncated: boolean;
  candidates: ExplainCandidate[];
  canReport: boolean;
  feedbackPhase: FeedbackPhase;
  feedbackNote: string;
  toggle: () => void;
  retry: () => void;
  chooseCandidate: (candidate: ExplainCandidate) => void;
  openFeedback: () => void;
  closeFeedback: () => void;
  setFeedbackNote: (note: string) => void;
  submitFeedback: () => Promise<void>;
}

interface ExplainState {
  phase: ExplainPhase;
  body: string | undefined;
  truncated: boolean;
  candidates: ExplainCandidate[];
  explainId: string | undefined;
}

const IDLE_STATE: ExplainState = {
  phase: "idle",
  body: undefined,
  truncated: false,
  candidates: [],
  explainId: undefined,
};

/**
 * Map a failed explain call to its UI phase. The explain route answers a quota refusal with
 * HTTP 200 and status `quota_exhausted` (see `stateFromResponse`), so a thrown error is never a
 * quota state: HTTP 503 and every other status are errors, a status-less network failure is offline.
 */
export function classifyExplainError(error: unknown): ExplainPhase {
  const normalized = error as Partial<NormalizedError> | undefined;
  const offlineBrowser = typeof navigator !== "undefined" && navigator.onLine === false;
  const networkFailure =
    normalized?.status === undefined &&
    (normalized?.code === "ERR_NETWORK" || normalized?.code === "ECONNABORTED");
  if (offlineBrowser || networkFailure) return "offline";
  return "error";
}

function stateFromResponse(response: ExplainResponse): ExplainState {
  if (response.status === "ok") {
    return {
      phase: "populated",
      body: response.body ?? "",
      truncated: response.truncated ?? false,
      candidates: [],
      explainId: response.explainId,
    };
  }
  if (response.status === "candidates") {
    return { ...IDLE_STATE, phase: "candidates", candidates: response.candidates ?? [] };
  }
  if (response.status === "quota_exhausted") {
    return { ...IDLE_STATE, phase: "quota-exhausted" };
  }
  return { ...IDLE_STATE, phase: "empty" };
}

const RETRYABLE: ReadonlySet<ExplainPhase> = new Set(["idle", "error", "offline"]);

export function useExplain(subject: ExplainSubject, options: UseExplainOptions): UseExplainResult {
  const { isGuest } = options;
  const [expanded, setExpanded] = useState(false);
  const [target, setTarget] = useState<ExplainSubject>(subject);
  const [state, setState] = useState<ExplainState>(IDLE_STATE);
  const [feedbackPhase, setFeedbackPhase] = useState<FeedbackPhase>("closed");
  const [feedbackNote, setFeedbackNoteState] = useState("");
  const requestSeq = useRef(0);

  // A new subject is a new explanation: reset everything, collapsed.
  const { contentId, kind, level } = subject;
  useEffect(() => {
    requestSeq.current += 1;
    setTarget({ contentId, kind, level });
    setState(IDLE_STATE);
    setFeedbackPhase("closed");
    setFeedbackNoteState("");
    setExpanded(false);
  }, [contentId, kind, level]);

  const load = useCallback(async (request: ExplainSubject) => {
    const seq = ++requestSeq.current;
    setState({ ...IDLE_STATE, phase: "loading" });
    setFeedbackPhase("closed");
    setFeedbackNoteState("");
    try {
      const response = await fetchExplain(request);
      if (seq !== requestSeq.current) return;
      setState(stateFromResponse(response));
    } catch (error) {
      if (seq !== requestSeq.current) return;
      setState({ ...IDLE_STATE, phase: classifyExplainError(error) });
    }
  }, []);

  const toggle = useCallback(() => {
    const next = !expanded;
    setExpanded(next);
    if (next && RETRYABLE.has(state.phase)) {
      void load(target);
    }
  }, [expanded, state.phase, target, load]);

  const retry = useCallback(() => {
    if (state.phase === "error" || state.phase === "offline") {
      void load(target);
    }
  }, [state.phase, target, load]);

  const chooseCandidate = useCallback(
    (candidate: ExplainCandidate) => {
      const next: ExplainSubject = {
        contentId: candidate.contentId,
        kind: candidate.kind,
        level: target.level,
      };
      setTarget(next);
      void load(next);
    },
    [target.level, load],
  );

  const canReport = !isGuest && state.phase === "populated" && state.explainId !== undefined;

  const openFeedback = useCallback(() => {
    if (canReport) setFeedbackPhase("open");
  }, [canReport]);

  const closeFeedback = useCallback(() => {
    setFeedbackPhase((phase) => (phase === "submitting" ? phase : "closed"));
  }, []);

  const setFeedbackNote = useCallback((note: string) => {
    setFeedbackNoteState(note);
  }, []);

  const explainId = state.explainId;
  const submitFeedback = useCallback(async () => {
    if (!canReport || explainId === undefined) return;
    setFeedbackPhase("submitting");
    const trimmed = feedbackNote.trim();
    try {
      await submitExplainFeedback({
        explainId,
        ...(trimmed.length > 0 ? { note: trimmed } : {}),
      });
      setFeedbackPhase("sent");
    } catch {
      setFeedbackPhase("failed");
    }
  }, [canReport, explainId, feedbackNote]);

  return {
    expanded,
    phase: state.phase,
    body: state.body,
    truncated: state.truncated,
    candidates: state.candidates,
    canReport,
    feedbackPhase,
    feedbackNote,
    toggle,
    retry,
    chooseCandidate,
    openFeedback,
    closeFeedback,
    setFeedbackNote,
    submitFeedback,
  };
}
