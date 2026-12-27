/**
 * @file features/session/hooks/useWordSheet.ts
 * @description State of the session word sheet (Epic 51 / Story 51-3). Composes the
 * existing reader hooks, so the sheet never duplicates a lookup, a save or a
 * playback path:
 * - `useWordLookup` supplies the pinyin and gloss for the glyph;
 * - `useSaveWord` saves the looked-up word through the existing review write;
 * - `useAudioItemPlayback` plays the glyph (Play).
 * Save is allowed only when the lookup grants a save dimension, as in the reader:
 * a learner with no track cannot save until they choose a goal.
 */
import { useAudioItemPlayback } from "shared/hooks";
import { useSaveWord, useWordLookup } from "../../readers/hooks";
import type { UseWordLookupResult, UseSaveWordResult } from "../../readers/hooks";
import type { WordLookupResponse } from "../../readers/types/api";

export type UseWordSheetResult = {
  lookup: UseWordLookupResult;
  /** The looked-up word, only when the lookup is `ready`. */
  word: WordLookupResponse | null;
  /** True when the lookup grants a save dimension (a signed-in learner with a track). */
  saveAllowed: boolean;
  save: UseSaveWordResult;
  /** True while the glyph's audio is loading. */
  isPlayLoading: boolean;
  /** Audio error text, or null. */
  playError: string | null;
  /** Plays the glyph's pronunciation. */
  play: () => void;
};

export function useWordSheet(glyph: string): UseWordSheetResult {
  const lookup = useWordLookup(glyph);
  const word = lookup.data;
  const saveAllowed = word !== null && word.saveDimension !== null;
  const save = useSaveWord(word?.wordId ?? null, saveAllowed);
  const tts = useAudioItemPlayback();

  return {
    lookup,
    word,
    saveAllowed,
    save,
    isPlayLoading: tts.isLoading,
    playError: tts.error,
    play: () => tts.play(glyph),
  };
}
