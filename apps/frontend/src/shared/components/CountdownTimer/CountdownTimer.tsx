/**
 * CountdownTimer.tsx
 * Props-driven countdown display (value in, state word out). Generalised from the quiz Timer (Epic 46 / Story 46-7).
 *
 * Formats seconds as M:SS. Warning at <30s, danger at <10s, and the value gains a state word at both thresholds, so
 * urgency is never carried by colour alone (WCAG 1.4.1). It holds no state and runs no interval: the host owns the
 * clock and the time-up announcement (a ticking live region would be noise; the host announces once).
 * No glyph: the countdown is a number the colour already qualifies, and emoji is not an icon (ADR-010 / Q8).
 */
import { Box } from "@coji831/spine-react";
import { countdownState, countdownText } from "./countdown";
import type { CountdownState } from "./countdown";

export interface CountdownTimerProps {
  /** Seconds left. Zero or below renders the expired state. */
  seconds: number;
  /** Extra class on the root, e.g. a host's own hook. */
  className?: string;
  /** Extra class on the value span, e.g. a host's own hook. */
  valueClassName?: string;
}

const STATE_CLASS: Record<CountdownState, string> = {
  running: "",
  warning: "text-warning",
  danger: "text-error",
  expired: "text-error",
};

/** Countdown display. */
export function CountdownTimer({ seconds, className, valueClassName }: CountdownTimerProps) {
  const state = countdownState(seconds);
  const rootClass = ["flex-col-center", className, "gap-xs", STATE_CLASS[state]]
    .filter(Boolean)
    .join(" ");
  const valueClass = [valueClassName, "font-md"].filter(Boolean).join(" ");
  return (
    <Box padding="sm" className={rootClass}>
      <span className={valueClass}>{countdownText(seconds)}</span>
    </Box>
  );
}
