/**
 * @file components/SpeakingPromptSurface.tsx
 * @description `/learn/speaking-prompt` surface (Epic 37 Story 37-6): detail
 * archetype, PageShell -> PageHeader -> PageStack. Composes the 15-minute timer,
 * the external log form and the tutor links; no page max-width, no page grid.
 *
 * Logging: a completed prompt logs a 15-minute `prompt` session; finish early,
 * leaving the route or closing the page logs the whole elapsed minutes (at
 * least 1) as an `external` session. The exit path writes through the
 * synchronous stores (guest store or the replayable queue), since a request
 * cannot be awaited during unload. Focus moves once on entry to a feature-owned
 * anchor next to the heading; no other focus is moved.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { SPEAKING_PROMPTS } from "@mandarin/shared-constants";
import { PageHeader, PageShell, PageStack } from "shared/components";
import { useLogSpeaking } from "../hooks/useLogSpeaking";
import { usePromptTimer } from "../hooks/usePromptTimer";
import { addGuestSpeakingLog } from "../stores/guestSpeakingStore";
import { enqueuePendingLog } from "../stores/pendingLogQueue";
import type { SpeakingLogRequest } from "../types";
import { planPromptLog } from "../utils/promptTimer";
import { ExternalLogForm } from "./ExternalLogForm";
import { PromptTimer } from "./PromptTimer";
import "./SpeakingPromptSurface.css";
import { TutorLinks } from "./TutorLinks";

export interface SpeakingPromptSurfaceProps {
  isGuest: boolean;
}

export const PROMPT_PAGE_TITLE = "15-minute speaking prompt";
export const PROMPT_PAGE_DESCRIPTION =
  "Talk without a script until the timer ends. Say it out loud, even if it is not perfect.";
export const PROMPT_FOCUS_TEXT = "Speaking prompt ready. Press Start when you are ready.";
export const LOGGED_PROMPT_MESSAGE = "Prompt complete. 15 minutes logged.";
export const LOGGED_GUEST_SUFFIX = "Logged on this device only";
export const SHORT_SESSION_MESSAGE = "Stopped. Under one minute is not logged.";
export const QUEUED_MESSAGE =
  "Could not save right now. Your minutes are kept and will be sent later.";

function randomPrompt() {
  return SPEAKING_PROMPTS[Math.floor(Math.random() * SPEAKING_PROMPTS.length)];
}

export function SpeakingPromptSurface({ isGuest }: SpeakingPromptSurfaceProps) {
  const { log } = useLogSpeaking({ isGuest });
  const [prompt, setPrompt] = useState(randomPrompt);
  const [outcome, setOutcome] = useState("");
  const [failed, setFailed] = useState(false);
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
      setFailed(result === "queued");
      if (result === "queued") {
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

  const handleComplete = useCallback(() => {
    void logPlan(timer.readElapsed(), true);
  }, [logPlan, timer]);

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
      else enqueuePendingLog(entry);
    };
    window.addEventListener("pagehide", flushOnExit);
    return () => {
      window.removeEventListener("pagehide", flushOnExit);
      flushOnExit();
    };
  }, []);

  const reset = () => {
    setOutcome("");
    setFailed(false);
    setPrompt(randomPrompt());
    timer.reset();
  };

  return (
    <PageShell archetype="detail">
      <PageStack size="default">
        <PageHeader title={PROMPT_PAGE_TITLE} description={PROMPT_PAGE_DESCRIPTION} />
        <span ref={anchorRef} tabIndex={-1} className="sr-only">
          {PROMPT_FOCUS_TEXT}
        </span>
        <p className="font-lg text-primary m-0">{prompt.topic}</p>
        <PromptTimer
          phase={timer.phase}
          remainingMs={timer.remainingMs}
          statusMessage={failed ? "" : outcome || timer.announcement}
          onStart={timer.start}
          onPause={timer.pause}
          onResume={timer.resume}
          onFinishEarly={finishEarly}
          onReset={reset}
        />
        {failed ? (
          <p role="alert" className="font-md text-error m-0">
            {QUEUED_MESSAGE}
          </p>
        ) : null}
        <ExternalLogForm isGuest={isGuest} />
        <TutorLinks />
      </PageStack>
    </PageShell>
  );
}
