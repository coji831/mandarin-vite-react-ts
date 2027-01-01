/**
 * @file hooks/useSpeakPrompt.ts
 * @description State of the prompt screen for a known sign-in state (Epic 56 Stories 56-5, 56-6): Model, Record
 *   and Mine, Done (drops the recording, marks "said", moves on, opens the log sheet), "Can't speak now", and where
 *   Save leads. Starting one sound stops the other.
 */
import { useCallback, useState } from "react";
import { useNavigate } from "react-router-dom";
import type { SpeakingPhrasePrompt } from "@mandarin/shared-constants";
import { speak_page } from "shared/constants";
import type { SpeakRouteState } from "../types";
import { useLogSpeaking } from "./useLogSpeaking";
import { useModelAudio } from "./useModelAudio";
import { useSpeakingWords } from "./useSpeakingWords";
import { useTake } from "./useTake";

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
  const take = useTake();
  const { log, isSubmitting } = useLogSpeaking({ isGuest, userId });
  /** Length of the prompt just finished; null while the log sheet is closed. */
  const [doneMinutes, setDoneMinutes] = useState<number | null>(null);

  const leaveTo = (state: SpeakRouteState) => navigate(speak_page, { state });

  return {
    audioFailed: audio.failed,
    playModel: () => {
      take.stopPlayback();
      audio.playModel(prompt.id, prompt.hanzi);
    },
    micBlocked: take.micBlocked,
    isRecording: take.isRecording,
    hasTake: take.hasTake,
    toggleRecording: () => {
      // The microphone must not pick up the model.
      audio.stop();
      take.toggleRecording();
    },
    playTake: () => {
      audio.stop();
      take.playTake();
    },
    later: () => leaveTo({ speakLater: true }),
    done: () => {
      audio.stop();
      take.reset();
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
