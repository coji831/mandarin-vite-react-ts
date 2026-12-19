/**
 * @file hooks/useRecordReveal.ts
 * @description Logs one Pinyin reveal tap once its word id is known (Epic 40 / Story 40-4).
 *
 * The tap-to-reveal handler itself does not change: the popover opens as before, and
 * this hook logs the reveal from the lookup's `wordId` in the background. The service
 * is best-effort and never rejects, so a failed log cannot block the reveal on screen.
 * A null `wordId` (no lookup yet, or a glyph with no word row) logs nothing.
 */
import { useEffect } from "react";
import { recordWordReveal } from "../services/wordLookupService";

export function useRecordReveal(wordId: string | null): void {
  useEffect(() => {
    if (wordId === null) return;
    void recordWordReveal(wordId);
  }, [wordId]);
}
