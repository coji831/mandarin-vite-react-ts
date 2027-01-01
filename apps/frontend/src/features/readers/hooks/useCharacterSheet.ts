/**
 * @file features/readers/hooks/useCharacterSheet.ts
 * @description Open state for the reader's CharacterSheet (Epic 54 / Story 54-4). The word token focused when
 * the first sheet opened is remembered; closing returns focus there on the next frame.
 */
import { useCallback, useRef, useState } from "react";
import type { WordSource } from "../types/wordSource";

/** The open character sheet: the character and the word it was opened from. */
export type CharacterSheetState = { glyph: string; source: WordSource };

export interface UseCharacterSheetResult {
  characterSheet: CharacterSheetState | null;
  rememberWordTrigger: () => void;
  openCharacter: (glyph: string, source: WordSource) => void;
  closeCharacter: () => void;
}

export function useCharacterSheet(): UseCharacterSheetResult {
  const [characterSheet, setCharacterSheet] = useState<CharacterSheetState | null>(null);
  const wordTrigger = useRef<HTMLElement | null>(null);

  const rememberWordTrigger = useCallback(() => {
    const active = document.activeElement;
    wordTrigger.current = active instanceof HTMLElement ? active : null;
  }, []);

  const openCharacter = useCallback((glyph: string, source: WordSource) => {
    setCharacterSheet({ glyph, source });
  }, []);

  const closeCharacter = useCallback(() => {
    setCharacterSheet(null);
    const trigger = wordTrigger.current;
    requestAnimationFrame(() => {
      if (trigger?.isConnected) trigger.focus();
    });
  }, []);

  return { characterSheet, rememberWordTrigger, openCharacter, closeCharacter };
}
