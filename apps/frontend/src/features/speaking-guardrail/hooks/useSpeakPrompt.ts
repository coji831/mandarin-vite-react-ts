/**
 * @file hooks/useSpeakPrompt.ts
 * @description State of the prompt screen for a known sign-in state (Epic 56 Stories 56-5, 56-6): Model, Record
 *   and Mine, Done (drops the recording, marks "said", records the prompt as finished and goes to the hub, which
 *   opens the log sheet), and "Can't speak now". Starting one sound stops the other, and Model ends a recording so the
 *   take does not hold it.
 */
import { useCallback } from "react";
import { useNavigate } from "react-router-dom";
import type { SpeakingPhrasePrompt } from "@mandarin/shared-constants";
import { speak_page } from "shared/constants";
import type { SpeakRouteState } from "../types";
import { useModelAudio } from "./useModelAudio";
import { useSpeakingWords } from "./useSpeakingWords";
import { useTake } from "./useTake";

export interface UseSpeakPromptOptions {
  prompt: SpeakingPhrasePrompt;
  /** Records the prompt as finished. */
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

  const leaveTo = (state: SpeakRouteState) => navigate(speak_page, { state });

  return {
    audioFailed: audio.failed,
    playModel: () => {
      take.stopRecording();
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
      onDone();
      leaveTo({ donePromptId: prompt.id });
    },
  };
}
