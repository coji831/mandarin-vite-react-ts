/**
 * @file features/audio-first/components/AudioWindowCue.tsx
 * @description Container for the audio-first answer window (Epic 38 / Story 38-7).
 * Plays the prompt through the existing `useAudioItemPlayback` hook (whose manager
 * owns the native audio element), counts the window with `useResponseWindow` and
 * renders `ResponseWindowCueView`. Mount it with `key={itemId}` so each prompt gets
 * a fresh window. Never calls `apiClient`; HTTP stays in the audio service layer.
 */
import { useEffect } from "react";
import { useAudioItemPlayback, useHanzi } from "shared/hooks";
import { useOnlineStatus } from "../hooks/useOnlineStatus";
import { useResponseWindow } from "../hooks/useResponseWindow";
import { ResponseWindowCueView } from "./ResponseWindowCueView";

export type AudioWindowCueProps = {
  /** Text sent to TTS; also the text fallback when audio fails. */
  text: string;
  /** The text is a radical, so the fallback shows its radical form. */
  isRadical?: boolean;
  windowMs: number;
  replayAllowed: boolean;
  /** False once the item is answered or revealed: the clock stops. */
  enabled: boolean;
  /** Called once at expiry so the host reveals the answer (never auto-advances). */
  onExpire: () => void;
};

export function AudioWindowCue({
  text,
  isRadical = false,
  windowMs,
  replayAllowed,
  enabled,
  onExpire,
}: AudioWindowCueProps) {
  const { play, isPlaying, isLoading, status, error } = useAudioItemPlayback();
  const online = useOnlineStatus();
  const script = useHanzi();
  const audioFailed = Boolean(error) || status === "error";
  const paused = audioFailed || status === "blocked";
  const { state, remainingSeconds } = useResponseWindow({
    windowMs,
    enabled,
    holding: isPlaying || isLoading,
    paused,
    onExpire,
  });

  useEffect(() => {
    if (enabled) play(text);
    // One prompt play per mounted item; replay is the learner's action.
  }, [enabled, play, text]);

  return (
    <ResponseWindowCueView
      state={state}
      remainingSeconds={remainingSeconds}
      replayAllowed={replayAllowed}
      replayDisabled={isLoading}
      onReplay={() => play(text)}
      audioFailed={audioFailed}
      fallbackText={(isRadical ? script.radical : script.text)(text)}
      fallbackLang={script.lang}
      offline={!online}
    />
  );
}
