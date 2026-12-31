/**
 * @file features/session/hooks/useReadBodyState.ts
 * @description UI state for the daily-run read step: the "Show meaning" toggle
 * and the word currently open in the word sheet.
 */

import { useCallback, useState } from "react";

export type UseReadBodyStateResult = {
  showMeaning: boolean;
  toggleMeaning: () => void;
  openGlyph: string | null;
  openWord: (glyph: string) => void;
  closeWord: () => void;
};

export function useReadBodyState(): UseReadBodyStateResult {
  const [showMeaning, setShowMeaning] = useState(false);
  const [openGlyph, setOpenGlyph] = useState<string | null>(null);
  const toggleMeaning = useCallback(() => setShowMeaning((open) => !open), []);
  const openWord = useCallback((glyph: string) => setOpenGlyph(glyph), []);
  const closeWord = useCallback(() => setOpenGlyph(null), []);
  return { showMeaning, toggleMeaning, openGlyph, openWord, closeWord };
}
