/**
 * @file utils/promptTimer.ts
 * @description Pure timestamp math for the 15-minute speaking prompt (Epic 37
 * Story 37-6). Elapsed time is always derived from `Date.now` deltas, never from
 * counting ticks, so a throttled background tab cannot drift the clock.
 */
import { SPEAKING_PROMPT_MINUTES, SPEAKING_SESSION_TYPES } from "@mandarin/shared-constants";
import type { SpeakingSessionType } from "../types";

export const MS_PER_MINUTE = 60_000;
export const PROMPT_DURATION_MS = SPEAKING_PROMPT_MINUTES * MS_PER_MINUTE;

export type PromptTimerPhase = "idle" | "running" | "paused" | "stopped" | "done";

export interface PromptTimerClock {
  /** Time banked from earlier running spans. */
  accumulatedMs: number;
  /** Start of the current running span, or null while not running. */
  startedAt: number | null;
}

/** Elapsed milliseconds at `now`, clamped to `[0, durationMs]`. */
export function elapsedMs(
  clock: PromptTimerClock,
  now: number,
  durationMs: number = PROMPT_DURATION_MS,
): number {
  const running = clock.startedAt === null ? 0 : Math.max(0, now - clock.startedAt);
  return Math.min(durationMs, clock.accumulatedMs + running);
}

/** `mm:ss` readout of the remaining time (rounded up so 0:00 means finished). */
export function formatRemaining(remainingMs: number): string {
  const totalSeconds = Math.max(0, Math.ceil(remainingMs / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export interface Milestone {
  id: "five-left" | "one-left";
  atElapsedMs: number;
  message: string;
}

/** Announced once each, never per second. */
export const PROMPT_MILESTONES: readonly Milestone[] = [
  {
    id: "five-left",
    atElapsedMs: PROMPT_DURATION_MS - 5 * MS_PER_MINUTE,
    message: "5 minutes left.",
  },
  { id: "one-left", atElapsedMs: PROMPT_DURATION_MS - MS_PER_MINUTE, message: "1 minute left." },
];

export const START_MESSAGE = "Timer started. 15 minutes. Start speaking.";
export const DONE_MESSAGE = "Time is up. Well done.";

export interface PromptLogPlan {
  sessionType: SpeakingSessionType;
  durationMinutes: number;
}

/**
 * What to log for a session that ran `elapsed` ms. A completed prompt is a
 * `prompt` session of exactly 15 minutes (the server requires it). An early
 * stop logs only the whole elapsed minutes, and goes as an `external` session
 * because the server accepts a `prompt` session only at the full length.
 * Returns null under one whole minute: nothing worth recording.
 */
export function planPromptLog(elapsed: number, completed: boolean): PromptLogPlan | null {
  if (completed) {
    return {
      sessionType: SPEAKING_SESSION_TYPES.PROMPT as SpeakingSessionType,
      durationMinutes: SPEAKING_PROMPT_MINUTES,
    };
  }
  const minutes = Math.floor(elapsed / MS_PER_MINUTE);
  if (minutes < 1) return null;
  return {
    sessionType: SPEAKING_SESSION_TYPES.EXTERNAL as SpeakingSessionType,
    durationMinutes: minutes,
  };
}

export const EXTERNAL_MIN_MINUTES = 1;
export const EXTERNAL_MAX_MINUTES = 240;

/** Parses the minutes field; returns the whole number or an error message. */
export function validateExternalMinutes(
  raw: string,
): { ok: true; minutes: number } | { ok: false; error: string } {
  const text = raw.trim();
  if (text === "") return { ok: false, error: "Enter the minutes you spoke." };
  const value = Number(text);
  if (!Number.isInteger(value)) return { ok: false, error: "Use a whole number of minutes." };
  if (value < EXTERNAL_MIN_MINUTES || value > EXTERNAL_MAX_MINUTES) {
    return {
      ok: false,
      error: `Minutes must be between ${EXTERNAL_MIN_MINUTES} and ${EXTERNAL_MAX_MINUTES}.`,
    };
  }
  return { ok: true, minutes: value };
}
