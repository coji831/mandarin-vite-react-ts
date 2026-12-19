/**
 * @file components/SpeakingGuardrailPanel.tsx
 * @description Container mounted by the dashboard (Epic 37 Story 37-5). Reads
 * `useSpeakingStatus`, derives the gauge and the nudges, and navigates to the
 * guided prompt. Guests get the same gauge from session-local minutes and NO
 * nudges (guest parity); nothing here gates a route.
 */
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { SPEAKING_TARGET_FLOOR_MINUTES } from "@mandarin/shared-constants";
import { learn_speaking_prompt } from "shared/constants";
import { useSpeakingStatus } from "../hooks";
import { hasSeenBelowPaceNudge, markBelowPaceNudgeSeen } from "../stores/nudgeSeenStore";
import { SpeakingGauge } from "./SpeakingGauge";
import { SpeakingNudgeBanner } from "./SpeakingNudgeBanner";

export interface SpeakingGuardrailPanelProps {
  isGuest: boolean;
}

export function SpeakingGuardrailPanel({ isGuest }: SpeakingGuardrailPanelProps) {
  const navigate = useNavigate();
  const { status, isLoading, hasError, guestWeekMinutes, refresh } = useSpeakingStatus({
    isGuest,
  });
  const [shownWeek, setShownWeek] = useState<string | null>(null);

  const belowPaceWeek = !isGuest && status?.belowPace ? status.isoWeekKey : null;
  useEffect(() => {
    if (belowPaceWeek && !hasSeenBelowPaceNudge(belowPaceWeek)) {
      markBelowPaceNudgeSeen(belowPaceWeek);
      setShownWeek(belowPaceWeek);
    }
  }, [belowPaceWeek]);

  const openPrompt = () => navigate(learn_speaking_prompt);
  const weekMinutes = isGuest ? guestWeekMinutes : (status?.weekMinutes ?? 0);
  const targetMinutes = status?.targetMinutes ?? SPEAKING_TARGET_FLOOR_MINUTES;

  return (
    <>
      {!isGuest && status?.guardrailActive ? (
        <SpeakingNudgeBanner
          kind="zero-output"
          onStartPrompt={openPrompt}
          tutorLinks={status.tutorLinks}
        />
      ) : null}
      {belowPaceWeek && shownWeek === belowPaceWeek && !status?.guardrailActive ? (
        <SpeakingNudgeBanner
          kind="below-pace"
          onStartPrompt={openPrompt}
          weekMinutes={status?.weekMinutes}
          paceMinutes={status?.paceMinutes}
        />
      ) : null}
      <SpeakingGauge
        weekMinutes={weekMinutes}
        targetMinutes={targetMinutes}
        paceMinutes={isGuest ? undefined : status?.paceMinutes}
        isLoading={isLoading && !status}
        hasError={hasError}
        onRetry={() => void refresh()}
        onStartPrompt={openPrompt}
      />
    </>
  );
}
