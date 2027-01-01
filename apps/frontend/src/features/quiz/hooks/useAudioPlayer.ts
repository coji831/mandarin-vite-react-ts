/**
 * useAudioPlayer.ts
 * Phase 1 Gate Quiz — Play-state and playback handler for AudioPlayer.
 */

import { useCallback, useState } from "react";
import { resolveHanzi } from "@mandarin/shared-utils";
import { useAudioItemPlayback, usePinyinCharacterMap } from "shared/hooks";

export interface UseAudioPlayerOptions {
  audioKey: string;
  character?: string | null;
}

export interface UseAudioPlayerResult {
  hasPlayed: boolean;
  isBlocked: boolean;
  buttonDisabled: boolean;
  isPlaying: boolean;
  isLoading: boolean;
  error: unknown;
  handlePlay: () => void;
}

/** Resolves the Hanzi for a pinyin key and plays it through the shared audio manager. */
export function useAudioPlayer({
  audioKey,
  character,
}: UseAudioPlayerOptions): UseAudioPlayerResult {
  const [hasPlayed, setHasPlayed] = useState(false);
  const { play, isPlaying, isLoading, error, status } = useAudioItemPlayback();
  const { charMap } = usePinyinCharacterMap();

  const handlePlay = useCallback(() => {
    // Phase 1b universalization: use the Hanzi character directly when provided
    // (never depends on the charMap being loaded); otherwise resolve the pinyin
    // audio key → Hanzi before TTS. Silently skip when no glyph is available.
    const chineseText = character || resolveHanzi(audioKey, charMap);
    if (!chineseText) return;
    play(chineseText);
    setHasPlayed(true);
  }, [audioKey, character, charMap, play]);

  return {
    hasPlayed,
    isBlocked: status === "blocked",
    buttonDisabled: isPlaying || isLoading,
    isPlaying,
    isLoading,
    error,
    handlePlay,
  };
}
