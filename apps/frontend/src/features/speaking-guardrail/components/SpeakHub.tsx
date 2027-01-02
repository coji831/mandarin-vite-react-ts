/**
 * @file components/SpeakHub.tsx
 * @description The speaking hub for a known sign-in state (Epic 56 Story 56-4): wires `useSpeakHub` to the view and
 *   the log and tutor sheets. "Log time" logs an `external` session with the prompt's length suggested. Arriving from
 *   Done, the sheet is open for a `prompt` session and the card keeps the finished prompt, also once saved; closing it
 *   unsaved moves the card on.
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
  /** The prompt finished with Done just before arriving. */
  donePromptId?: string | null;
}

export function SpeakHub({ isGuest, userId, donePromptId = null }: SpeakHubProps) {
  const hub = useSpeakHub({ isGuest, userId, donePromptId });
  const { prompt: nextUp } = useCurrentPrompt();
  const prompt = hub.donePrompt ?? nextUp;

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
        startRef={hub.startRef}
        redoPromptId={hub.donePrompt?.id}
      />
      <SpeakingLogSheet
        isOpen={hub.logging !== null}
        onClose={hub.closeLog}
        sessionType={hub.logging ?? SPEAKING_SESSION_TYPES.EXTERNAL}
        suggestedMinutes={prompt.minutes}
        log={hub.log}
        pendingCount={hub.pendingCount}
        isPending={hub.isPending}
        isSubmitting={hub.isSubmitting}
        onSaved={hub.onSaved}
      />
      <TutorSheet isOpen={hub.tutorsOpen} onClose={hub.closeTutors} />
    </>
  );
}
