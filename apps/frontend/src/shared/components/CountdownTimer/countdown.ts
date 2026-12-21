/**
 * countdown.ts — pure thresholds and wording for CountdownTimer (Epic 46 / Story 46-7).
 */
export type CountdownState = "running" | "warning" | "danger" | "expired";

/** Seconds below which the timer warns. */
export const COUNTDOWN_WARNING_SECONDS = 30;
/** Seconds below which the timer is in danger. */
export const COUNTDOWN_DANGER_SECONDS = 10;

export function countdownState(seconds: number): CountdownState {
  if (seconds <= 0) return "expired";
  if (seconds < COUNTDOWN_DANGER_SECONDS) return "danger";
  if (seconds < COUNTDOWN_WARNING_SECONDS) return "warning";
  return "running";
}

/** The visible text: the M:SS value, plus the state word at the warning and danger thresholds. */
export function countdownText(seconds: number): string {
  const state = countdownState(seconds);
  if (state === "expired") return "Time's up!";
  const formatted = `${Math.floor(seconds / 60)}:${(seconds % 60).toString().padStart(2, "0")}`;
  if (state === "danger") return `${formatted} left, almost out`;
  if (state === "warning") return `${formatted} left`;
  return formatted;
}
