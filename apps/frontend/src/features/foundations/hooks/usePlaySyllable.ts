/**
 * @file hooks/usePlaySyllable.ts
 * @description Plays the Hanzi a pinyin syllable resolves to and tracks which syllable is
 * playing. Pinyin is never sent to TTS.
 * Story 18.1: Blueprint step bodies
 */

import { useState } from "react";
import { resolveHanzi } from "@mandarin/shared-utils";
import type { PinyinCharacterMap } from "@mandarin/shared-utils";
import { useAudioItemPlayback } from "shared/hooks";

export interface UsePlaySyllableResult {
  playing: string | null;
  playSyllable: (syllable: string) => void;
}

export function usePlaySyllable(
  charMap: PinyinCharacterMap | null | undefined,
): UsePlaySyllableResult {
  const [playing, setPlaying] = useState<string | null>(null);
  const { play } = useAudioItemPlayback();

  const playSyllable = (syllable: string) => {
    const audioText = resolveHanzi(syllable, charMap);
    if (!audioText) return;
    setPlaying(syllable);
    play(audioText);
  };

  return { playing, playSyllable };
}
