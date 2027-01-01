/**
 * @file features/foundations/hooks/useTonesTab.ts
 * @description State and playback for the Tones tab: the pool load, and the per-card loading flag that
 * `handlePlay` sets while TTS for a tone, pair or rule example is in flight. Story 18.3.
 */
import { useEffect, useRef, useState } from "react";
import { resolveHanzi, isHanziText } from "@mandarin/shared-utils";
import { useAudioItemPlayback, usePinyinCharacterMap } from "shared/hooks";
import { usePinyinTonesPool, type UsePinyinTonesPoolResult } from "./usePinyinTonesPool";

export interface UseTonesTabResult extends UsePinyinTonesPoolResult {
  loadingPinyin: string | null;
  handlePlay: (text: string) => void;
}

export function useTonesTab(): UseTonesTabResult {
  const pool = usePinyinTonesPool();
  const [loadingPinyin, setLoadingPinyin] = useState<string | null>(null);
  const { play, isPlaying, isLoading } = useAudioItemPlayback();
  // Shared pinyin -> Hanzi map for TTS lookup (cross-feature, one deduped fetch).
  const { charMap } = usePinyinCharacterMap();

  // Phase 1b universalization: Hanzi passes through as-is (never depends on the
  // charMap being loaded); pinyin resolves -> Hanzi before TTS. Silently skip
  // (no play) when the syllable has no mapped character: never TTS pinyin.
  const handlePlay = (text: string) => {
    const audioText = isHanziText(text) ? text : resolveHanzi(text, charMap);
    if (!audioText) return; // silent skip
    setLoadingPinyin(text);
    play(audioText);
  };

  // Clear the per-card loading flag only on a transition OUT of a loading/playing
  // state, never on the same render a new click sets it. `play()` is
  // fire-and-forget: at click time the manager is still idle (the async word
  // fetch hasn't resolved yet), so clearing immediately would make the spinner
  // never display. `prevActiveRef` tracks the previous render's active state and
  // `loadingPinyin !== null` keeps the no-op guard.
  const prevActiveRef = useRef(false);
  useEffect(() => {
    const active = isLoading || isPlaying;
    if (prevActiveRef.current && !active && loadingPinyin !== null) {
      setLoadingPinyin(null);
    }
    prevActiveRef.current = active;
  }, [isLoading, isPlaying, loadingPinyin]);

  return { ...pool, loadingPinyin, handlePlay };
}
