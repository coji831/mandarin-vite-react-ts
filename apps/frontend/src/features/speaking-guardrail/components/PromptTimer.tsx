/**
 * @file components/PromptTimer.tsx
 * @description Presentational 15-minute timer (Epic 37 Story 37-6, design note
 * surface (b)). Spine has no timer component (recorded gap), so the readout is a
 * styled `role="timer"` text node. One `role="status"` region carries milestone
 * and outcome messages; the readout itself is never announced per second.
 * Native buttons only: Enter/Space fire `onClick` once.
 */
import { Box, Progress } from "@coji831/spine-react";
import { Button } from "shared/components";
import { PROMPT_DURATION_MS, formatRemaining, type PromptTimerPhase } from "../utils/promptTimer";

export interface PromptTimerProps {
  phase: PromptTimerPhase;
  remainingMs: number;
  /** Text for the single status region (milestone or outcome). */
  statusMessage: string;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onFinishEarly: () => void;
  /** Resets after a stopped or done session so a new one can begin. */
  onReset: () => void;
}

export const TIMER_LABEL = "Time remaining";
export const START_LABEL = "Start";
export const PAUSE_LABEL = "Pause";
export const RESUME_LABEL = "Resume";
export const FINISH_EARLY_LABEL = "Finish early";
export const AGAIN_LABEL = "Start another prompt";

export function PromptTimer({
  phase,
  remainingMs,
  statusMessage,
  onStart,
  onPause,
  onResume,
  onFinishEarly,
  onReset,
}: PromptTimerProps) {
  const elapsedPercent = Math.round(
    ((PROMPT_DURATION_MS - remainingMs) / PROMPT_DURATION_MS) * 100,
  );

  return (
    <Box variant="card-elevated" className="flex flex-col gap-md speaking-prompt__section">
      <div className="flex flex-col gap-xs">
        <span className="font-sm text-secondary" id="prompt-timer-label">
          {TIMER_LABEL}
        </span>
        <span
          role="timer"
          aria-labelledby="prompt-timer-label"
          className="font-3xl fw-700 text-primary"
        >
          {formatRemaining(remainingMs)}
        </span>
      </div>
      <Progress value={elapsedPercent} label="Prompt progress" aria-label="Prompt progress" />
      <div className="flex gap-sm">
        {phase === "idle" ? (
          <Button variant="primary" size="lg" onClick={onStart}>
            {START_LABEL}
          </Button>
        ) : null}
        {phase === "running" ? (
          <Button variant="secondary" onClick={onPause}>
            {PAUSE_LABEL}
          </Button>
        ) : null}
        {phase === "paused" ? (
          <Button variant="primary" onClick={onResume}>
            {RESUME_LABEL}
          </Button>
        ) : null}
        {phase === "running" || phase === "paused" ? (
          <Button variant="ghost" onClick={onFinishEarly}>
            {FINISH_EARLY_LABEL}
          </Button>
        ) : null}
        {phase === "stopped" || phase === "done" ? (
          <Button variant="primary" onClick={onReset}>
            {AGAIN_LABEL}
          </Button>
        ) : null}
      </div>
      <p role="status" aria-live="polite" aria-atomic="true" className="font-md text-secondary m-0">
        {statusMessage}
      </p>
    </Box>
  );
}
