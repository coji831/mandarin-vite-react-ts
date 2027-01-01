/**
 * @file components/SpeakPrompt.tsx
 * @description The prompt screen's body for a known sign-in state (Epic 56 Story 56-5): wires `useSpeakPrompt` to the
 *   view and the log sheet. Done logs a `prompt` session; closing the sheet logs nothing.
 */
import { SPEAKING_SESSION_TYPES } from "@mandarin/shared-constants";
import { useSpeakPrompt, type UseSpeakPromptOptions } from "../hooks/useSpeakPrompt";
import { SpeakingLogSheet } from "./SpeakingLogSheet";
import { SpeakPromptView } from "./SpeakPromptView";

export type SpeakPromptProps = UseSpeakPromptOptions;

export function SpeakPrompt(props: SpeakPromptProps) {
  const screen = useSpeakPrompt(props);

  return (
    <>
      <SpeakPromptView
        prompt={props.prompt}
        audioFailed={screen.audioFailed}
        micBlocked={screen.micBlocked}
        isRecording={screen.isRecording}
        hasTake={screen.hasTake}
        onModel={screen.playModel}
        onRecord={screen.toggleRecording}
        onMine={screen.playTake}
        onLater={screen.later}
        onDone={screen.done}
      />
      <SpeakingLogSheet
        isOpen={screen.logOpen}
        onClose={screen.closeLog}
        sessionType={SPEAKING_SESSION_TYPES.PROMPT}
        suggestedMinutes={screen.suggestedMinutes}
        log={screen.log}
        isSubmitting={screen.isSubmitting}
        onSaved={screen.onSaved}
      />
    </>
  );
}
