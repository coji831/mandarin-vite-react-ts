/**
 * @file hooks/usePromptTimer.ts
 * @description Timestamp-based 15-minute countdown (Epic 37 Story 37-6). The
 * interval only triggers a re-read of the clock; every value derives from
 * `now()` deltas, so a throttled background tab shows the right time on return.
 * Milestones (start, 5 min left, 1 min left, done) set one announcement string
 * for a single `role="status"` region; nothing announces per second.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import {
  DONE_MESSAGE,
  PROMPT_DURATION_MS,
  PROMPT_MILESTONES,
  START_MESSAGE,
  elapsedMs,
  type PromptTimerClock,
  type PromptTimerPhase,
} from "../utils/promptTimer";

export interface UsePromptTimerOptions {
  /** Clock source; injectable for tests. */
  now?: () => number;
  tickMs?: number;
  durationMs?: number;
  /** Called once when the countdown reaches zero. */
  onComplete?: () => void;
}

export interface UsePromptTimerResult {
  phase: PromptTimerPhase;
  elapsedMs: number;
  remainingMs: number;
  /** Latest milestone message; changes only at a milestone. */
  announcement: string;
  start: () => void;
  pause: () => void;
  resume: () => void;
  /** Stops early; returns the elapsed milliseconds at that moment. */
  finishEarly: () => number;
  /** Elapsed milliseconds right now (for unmount / unload logging). */
  readElapsed: () => number;
  readPhase: () => PromptTimerPhase;
  /** Marks the session as logged so an exit handler does not log it twice. */
  settle: () => void;
  /** Returns to idle for a new session. */
  reset: () => void;
}

const IDLE: PromptTimerClock = { accumulatedMs: 0, startedAt: null };

export function usePromptTimer({
  now = Date.now,
  tickMs = 250,
  durationMs = PROMPT_DURATION_MS,
  onComplete,
}: UsePromptTimerOptions = {}): UsePromptTimerResult {
  const clockRef = useRef<PromptTimerClock>(IDLE);
  const phaseRef = useRef<PromptTimerPhase>("idle");
  const announcedRef = useRef<Set<string>>(new Set());
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const [phase, setPhaseState] = useState<PromptTimerPhase>("idle");
  const [elapsed, setElapsed] = useState(0);
  const [announcement, setAnnouncement] = useState("");

  const setPhase = useCallback((next: PromptTimerPhase) => {
    phaseRef.current = next;
    setPhaseState(next);
  }, []);

  const readElapsed = useCallback(
    () => elapsedMs(clockRef.current, now(), durationMs),
    [now, durationMs],
  );

  const sync = useCallback(() => {
    if (phaseRef.current !== "running") return;
    const value = readElapsed();
    setElapsed(value);
    for (const milestone of PROMPT_MILESTONES) {
      if (value >= milestone.atElapsedMs && !announcedRef.current.has(milestone.id)) {
        announcedRef.current.add(milestone.id);
        if (value < durationMs) setAnnouncement(milestone.message);
      }
    }
    if (value >= durationMs) {
      clockRef.current = { accumulatedMs: durationMs, startedAt: null };
      setPhase("done");
      setAnnouncement(DONE_MESSAGE);
      onCompleteRef.current?.();
    }
  }, [readElapsed, durationMs, setPhase]);

  useEffect(() => {
    if (phase !== "running") return undefined;
    const id = window.setInterval(sync, tickMs);
    // A tab that was hidden catches up the moment it is visible again.
    const onVisible = () => {
      if (document.visibilityState === "visible") sync();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [phase, sync, tickMs]);

  const start = useCallback(() => {
    clockRef.current = { accumulatedMs: 0, startedAt: now() };
    announcedRef.current = new Set();
    setElapsed(0);
    setAnnouncement(START_MESSAGE);
    setPhase("running");
  }, [now, setPhase]);

  const pause = useCallback(() => {
    if (phaseRef.current !== "running") return;
    const value = readElapsed();
    clockRef.current = { accumulatedMs: value, startedAt: null };
    setElapsed(value);
    setPhase("paused");
  }, [readElapsed, setPhase]);

  const resume = useCallback(() => {
    if (phaseRef.current !== "paused") return;
    clockRef.current = { accumulatedMs: clockRef.current.accumulatedMs, startedAt: now() };
    setPhase("running");
  }, [now, setPhase]);

  const finishEarly = useCallback(() => {
    const value = readElapsed();
    clockRef.current = { accumulatedMs: value, startedAt: null };
    setElapsed(value);
    setPhase("stopped");
    return value;
  }, [readElapsed, setPhase]);

  const settle = useCallback(() => {
    clockRef.current = IDLE;
    phaseRef.current = "stopped";
  }, []);

  const reset = useCallback(() => {
    clockRef.current = IDLE;
    announcedRef.current = new Set();
    setElapsed(0);
    setAnnouncement("");
    setPhase("idle");
  }, [setPhase]);

  const readPhase = useCallback(() => phaseRef.current, []);

  return {
    phase,
    elapsedMs: elapsed,
    remainingMs: Math.max(0, durationMs - elapsed),
    announcement,
    start,
    pause,
    resume,
    finishEarly,
    readElapsed,
    readPhase,
    settle,
    reset,
  };
}
