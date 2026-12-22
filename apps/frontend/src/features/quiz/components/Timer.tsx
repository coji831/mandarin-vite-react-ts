/**
 * Timer.tsx
 * Phase 1 Gate Quiz — Countdown display
 *
 * Reads timer from store and hands the seconds to the shared, props-driven `CountdownTimer` (generalised in Epic 46 /
 * Story 46-7 so exam-prep reuses the same display). Output is unchanged: M:SS, a state word at <30s and <10s, and
 * "Time's up!" at zero — urgency is never carried by colour alone (WCAG 1.4.1).
 */

import { CountdownTimer } from "shared/components";
import { useQuizSessionStore } from "../stores/quizSessionStore";

/** Countdown timer display */
export function Timer() {
  const timer = useQuizSessionStore((s) => s.timer);
  return (
    <CountdownTimer seconds={timer} className="quiz-timer" valueClassName="quiz-timer__value" />
  );
}
