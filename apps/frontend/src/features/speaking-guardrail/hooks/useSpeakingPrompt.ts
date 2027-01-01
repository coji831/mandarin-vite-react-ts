/**
 * @file hooks/useSpeakingPrompt.ts
 * @description Prompt, timer and logging state for SpeakingPromptSurface. Logs the session
 * when it completes or is stopped early, and flushes whole elapsed minutes once on page exit
 * (route change or pagehide). Guests write to the session store; signed-in users to the
 * offline queue. Epic 37 Story 37-5.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { SPEAKING_PROMPTS } from "@mandarin/shared-constants";
import { useCompletionChime } from "./useCompletionChime";
import { useLogSpeaking } from "./useLogSpeaking";
import { usePromptTimer } from "./usePromptTimer";
import { addGuestSpeakingLog } from "../stores/guestSpeakingStore";
import { enqueuePendingLog } from "../stores/pendingLogQueue";
import type { SpeakingLogRequest } from "../types";
import { planPromptLog } from "../utils/promptTimer";

export const SHORT_SESSION_MESSAGE = "Stopped. Under one minute is not logged.";
export const LOGGED_PROMPT_MESSAGE = "Prompt complete. 15 minutes logged.";
export const LOGGED_GUEST_SUFFIX = "Logged on this device only";

function randomPrompt() {
  return SPEAKING_PROMPTS[Math.floor(Math.random() * SPEAKING_PROMPTS.length)];
}

export interface UseSpeakingPromptOptions {
  isGuest: boolean;
  userId: string | null;
}

export function useSpeakingPrompt({ isGuest, userId }: UseSpeakingPromptOptions) {
  const { log } = useLogSpeaking({ isGuest, userId });
  const [prompt, setPrompt] = useState(randomPrompt);
  const [outcome, setOutcome] = useState("");
  const [failure, setFailure] = useState<"queued" | "failed" | null>(null);
  const anchorRef = useRef<HTMLSpanElement>(null);

  const completeRef = useRef<() => void>(() => undefined);
  const timer = usePromptTimer({ onComplete: () => completeRef.current() });

  useEffect(() => {
    anchorRef.current?.focus({ preventScroll: true });
  }, []);

  const logPlan = useCallback(
    async (elapsed: number, completed: boolean) => {
      const plan = planPromptLog(elapsed, completed);
      if (!plan) {
        setOutcome(SHORT_SESSION_MESSAGE);
        return;
      }
      const result = await log(plan);
      const didFail = result === "queued" || result === "failed";
      setFailure(didFail ? result : null);
      if (didFail) {
        setOutcome("");
        return;
      }
      const base = completed
        ? LOGGED_PROMPT_MESSAGE
        : `Stopped. ${plan.durationMinutes} minutes logged.`;
      setOutcome(result === "guest" ? `${base} ${LOGGED_GUEST_SUFFIX}.` : base);
    },
    [log],
  );

  const playChime = useCompletionChime();
  const handleComplete = useCallback(() => {
    playChime();
    void logPlan(timer.readElapsed(), true);
  }, [logPlan, playChime, timer]);

  completeRef.current = handleComplete;

  const finishEarly = () => {
    const elapsed = timer.finishEarly();
    void logPlan(elapsed, false);
  };

  // Exit path (route change or page close): log whole elapsed minutes once.
  const timerRef = useRef(timer);
  timerRef.current = timer;
  const isGuestRef = useRef(isGuest);
  isGuestRef.current = isGuest;
  const userIdRef = useRef(userId);
  userIdRef.current = userId;
  useEffect(() => {
    const flushOnExit = () => {
      const current = timerRef.current;
      const phase = current.readPhase();
      if (phase !== "running" && phase !== "paused") return;
      const plan = planPromptLog(current.readElapsed(), false);
      current.settle();
      if (!plan) return;
      const entry: SpeakingLogRequest = {
        clientLogId:
          typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
            ? crypto.randomUUID()
            : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
        sessionType: plan.sessionType,
        durationMinutes: plan.durationMinutes,
        completedAt: new Date().toISOString(),
      };
      if (isGuestRef.current) addGuestSpeakingLog(entry);
      else if (userIdRef.current) enqueuePendingLog(userIdRef.current, entry);
    };
    window.addEventListener("pagehide", flushOnExit);
    return () => {
      window.removeEventListener("pagehide", flushOnExit);
      flushOnExit();
    };
  }, []);

  const reset = () => {
    setOutcome("");
    setFailure(null);
    setPrompt(randomPrompt());
    timer.reset();
  };

  return { prompt, outcome, failure, anchorRef, timer, finishEarly, reset };
}
