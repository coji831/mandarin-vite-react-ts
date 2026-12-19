/**
 * @file components/DailyPlanStrip.tsx
 * @description Dashboard daily-plan strip container (Epic 35 / Story 35-8,
 * D14). Reads `useDailyPlan` and wires navigation to the existing routes:
 *
 *   - Start today's session → the existing review entry (`/practices/review`).
 *     No composed review+quiz session route exists yet; the review entry is
 *     where a session starts, so the CTA stays honest and invents no route.
 *   - Choose track → `/learn/goal-router` (`learn_goal_router`).
 *   - Take the tone gate → `/learn/tone-gate` (`learn_tone_gate`).
 *
 * Mounted by `DashboardSections` after `ToneDemoCard` (authenticated phase 2+);
 * hidden for guests (the view renders nothing for the `hidden` state, so the
 * strip adds no landmark when absent). `fast_casual` shows the audio-first mix
 * from the server bands (Epic 38 / Story 38-8).
 */
import { useNavigate } from "react-router-dom";
import { learn_goal_router, learn_tone_gate, practices_review } from "shared/constants";
import { useDailyPlan } from "../hooks";
import { DailyPlanStripView } from "./DailyPlanStripView";

export function DailyPlanStrip() {
  const navigate = useNavigate();
  const { status, plan, degraded, errorMessage, track, retry } = useDailyPlan();

  return (
    <DailyPlanStripView
      state={status}
      plan={plan}
      degraded={degraded}
      track={track}
      errorMessage={errorMessage}
      onStart={() => navigate(practices_review)}
      onChooseTrack={() => navigate(learn_goal_router)}
      onTakeToneGate={() => navigate(learn_tone_gate)}
      onRetry={retry}
    />
  );
}
