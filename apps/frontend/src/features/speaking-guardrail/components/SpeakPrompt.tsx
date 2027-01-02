/**
 * @file components/SpeakPrompt.tsx
 * @description The prompt screen's body for a known sign-in state (Epic 56 Story 56-5): wires `useSpeakPrompt` to the
 *   view. Done goes to the hub, which opens the log sheet.
 */
import { useSpeakPrompt, type UseSpeakPromptOptions } from "../hooks/useSpeakPrompt";
import { SpeakPromptView } from "./SpeakPromptView";

export type SpeakPromptProps = UseSpeakPromptOptions;

export function SpeakPrompt(props: SpeakPromptProps) {
  const screen = useSpeakPrompt(props);

  return (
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
  );
}
