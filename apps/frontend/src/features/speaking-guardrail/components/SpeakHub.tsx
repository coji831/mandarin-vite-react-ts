/**
 * @file components/SpeakHub.tsx
 * @description The speaking hub for a known sign-in state (Epic 56 Story 56-4): wires `useSpeakHub` to the view and
 *   the log and tutor sheets. "Log time" logs an `external` session with the prompt's length suggested.
 */
import { SPEAKING_SESSION_TYPES } from "@mandarin/shared-constants";
import { useCurrentPrompt } from "../hooks/useCurrentPrompt";
import { useSpeakHub } from "../hooks/useSpeakHub";
import { SpeakHubView } from "./SpeakHubView";
import { SpeakingLogSheet } from "./SpeakingLogSheet";
import { TutorSheet } from "./TutorSheet";

export interface SpeakHubProps {
  isGuest: boolean;
  /** Signed-in user id; scopes the offline queue. `null` for a guest. */
  userId: string | null;
  /** Minutes saved on the prompt screen just before arriving. */
  savedMinutes?: number | null;
}

export function SpeakHub({ isGuest, userId, savedMinutes = null }: SpeakHubProps) {
  const hub = useSpeakHub({ isGuest, userId, initialSavedMinutes: savedMinutes });
  const { prompt } = useCurrentPrompt();

  return (
    <>
      <SpeakHubView
        view={hub.view}
        isGuest={isGuest}
        weekMinutes={hub.weekMinutes}
        targetMinutes={hub.targetMinutes}
        prompt={prompt}
        savedMinutes={hub.savedMinutes}
        onLogTime={hub.openLog}
        onOpenTutors={hub.openTutors}
        onRetry={() => void hub.retry()}
      />
      <SpeakingLogSheet
        isOpen={hub.logOpen}
        onClose={hub.closeLog}
        sessionType={SPEAKING_SESSION_TYPES.EXTERNAL}
        suggestedMinutes={prompt.minutes}
        log={hub.log}
        isSubmitting={hub.isSubmitting}
        onSaved={hub.onSaved}
      />
      <TutorSheet isOpen={hub.tutorsOpen} onClose={hub.closeTutors} />
    </>
  );
}
