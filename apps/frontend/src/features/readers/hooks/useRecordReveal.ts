/**
 * @file hooks/useRecordReveal.ts
 * @description Logs one Pinyin reveal tap once its word id is known (Epic 40 / Story 40-4).
 *
 * The tap-to-reveal handler itself does not change: the popover opens as before, and
 * this hook logs the reveal from the lookup's `wordId` in the background. The service
 * is best-effort and never rejects, so a failed log cannot block the reveal on screen.
 * A null `wordId` (no lookup yet, or a glyph with no word row) logs nothing.
 *
 * The route requires auth. The caller passes `enabled` (the signed-in state): a guest
 * makes no reveal request, so no 401 reaches the shared auth-refresh interceptor.
 */
import { useEffect } from "react";
import { recordWordReveal } from "../services/wordLookupService";

export function useRecordReveal(wordId: string | null, enabled: boolean): void {
  useEffect(() => {
    if (wordId === null || !enabled) return;
    void recordWordReveal(wordId);
  }, [wordId, enabled]);
}
