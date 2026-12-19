/**
 * @file hooks/useSaveWord.ts
 * @description One-tap save of a looked-up word to the review queue (Epic 39 / Story 39-5).
 *
 * States: `idle` → `saving` → `saved` (terminal, Save stays disabled), or
 * `saving` → `error` / `offline` (Save is re-enabled for a retry). A second call
 * while a save is in flight, or after success, is ignored; a ref guards the
 * window before React re-renders, so a double tap sends one write.
 */
import { useCallback, useRef, useState } from "react";
import type { SkillDimension } from "@mandarin/shared-types";
import { isOfflineFailure, saveWordToReview } from "../services/wordLookupService";

export type SaveWordState = "idle" | "saving" | "saved" | "error" | "offline";

export type UseSaveWordResult = {
  state: SaveWordState;
  save: () => void;
};

export function useSaveWord(
  wordId: string | null,
  skillDimension: SkillDimension | null,
): UseSaveWordResult {
  const [state, setState] = useState<SaveWordState>("idle");
  const inFlight = useRef(false);

  const save = useCallback(() => {
    if (wordId === null || skillDimension === null) return;
    if (inFlight.current || state === "saved") return;
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setState("offline");
      return;
    }

    inFlight.current = true;
    setState("saving");
    saveWordToReview({ wordId, skillDimension })
      .then(() => setState("saved"))
      .catch((error: unknown) => setState(isOfflineFailure(error) ? "offline" : "error"))
      .finally(() => {
        inFlight.current = false;
      });
  }, [wordId, skillDimension, state]);

  return { state, save };
}
