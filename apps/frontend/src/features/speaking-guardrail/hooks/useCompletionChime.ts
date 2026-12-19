/**
 * @file hooks/useCompletionChime.ts
 * @description Plays the generated end-of-timer chime once through the shared
 * AudioManager (Epic 37 Story 37-6). The cue is secondary: the manager owns the
 * autoplay and muted policy (a blocked or disallowed play ends in `blocked`, no
 * sound), and any failure is swallowed so the visual state and the `role="status"`
 * completion message stay the primary signal.
 */
import { useCallback } from "react";
import { getAudioManager, type AudioManager, type PlayableItem } from "shared/audio";

export const CHIME_URL = "/audio/speaking-chime.wav";

export const CHIME_ITEM: PlayableItem = {
  id: "speaking-prompt-chime",
  candidates: [{ kind: "url", url: CHIME_URL }],
  onAllFailed: "skip",
};

/** Returns a stable `playChime` that never throws. */
export function useCompletionChime(manager?: AudioManager): () => void {
  return useCallback(() => {
    try {
      const audio = manager ?? getAudioManager();
      void audio
        .load([CHIME_ITEM])
        .then(() => audio.play(0, "single"))
        .catch(() => undefined);
    } catch {
      // A missing or blocked audio backend must not break the completion flow.
    }
  }, [manager]);
}
