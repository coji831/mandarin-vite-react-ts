/**
 * @file hooks/useSpeakPrompt.ts
 * @description State of the prompt screen for a known sign-in state (Epic 56 Story 56-5): Model, Done (marks "said",
 *   moves on, opens the log sheet), "Can't speak now", and where Save leads.
 */
import { useCallback, useState } from "react";
import { useNavigate } from "react-router-dom";
import type { SpeakingPhrasePrompt } from "@mandarin/shared-constants";
import { speak_page } from "shared/constants";
import type { SpeakRouteState } from "../types";
import { useLogSpeaking } from "./useLogSpeaking";
import { useModelAudio } from "./useModelAudio";
import { useSpeakingWords } from "./useSpeakingWords";

export interface UseSpeakPromptOptions {
  prompt: SpeakingPhrasePrompt;
  /** Records the prompt as finished and shows the next one. */
  onDone: () => void;
  isGuest: boolean;
  userId: string | null;
}

export function useSpeakPrompt({ prompt, onDone, isGuest, userId }: UseSpeakPromptOptions) {
  const navigate = useNavigate();
  const mark = useSpeakingWords({ isGuest, userId });
  const onHeard = useCallback((promptId: string) => mark({ promptId, action: "heard" }), [mark]);
  const audio = useModelAudio(onHeard);
  const { log, isSubmitting } = useLogSpeaking({ isGuest, userId });
  /** Length of the prompt just finished; null while the log sheet is closed. */
  const [doneMinutes, setDoneMinutes] = useState<number | null>(null);

  const leaveTo = (state: SpeakRouteState) => navigate(speak_page, { state });

  return {
    audioFailed: audio.failed,
    playModel: () => audio.playModel(prompt.id, prompt.hanzi),
    later: () => leaveTo({ speakLater: true }),
    done: () => {
      audio.stop();
      mark({ promptId: prompt.id, action: "said" });
      setDoneMinutes(prompt.minutes);
      onDone();
    },
    log,
    isSubmitting,
    suggestedMinutes: doneMinutes ?? prompt.minutes,
    logOpen: doneMinutes !== null,
    closeLog: () => setDoneMinutes(null),
    onSaved: (savedMinutes: number) => leaveTo({ savedMinutes }),
  };
}
