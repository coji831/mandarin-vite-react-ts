/**
 * @file hooks/useSaveWord.ts
 * @description One-tap save of a looked-up word to the review queue (Epic 39 / Story 39-5).
 *
 * The save is keyed by `wordId` alone; the server derives the dimension, so this
 * hook never sends one. `saveAllowed` is the lookup's enablement (a guest, or a
 * learner with no track, is not allowed); when false, `save` is a no-op.
 *
 * States: `idle` → `saving` → `saved` (terminal, Save stays disabled), or
 * `saving` → `error` / `offline` / `unauthorized` (Save is re-enabled for a retry;
 * `unauthorized` shows the sign-in prompt). A second call while a save is in
 * flight, or after success, is ignored; a ref guards the window before React
 * re-renders, so a double tap sends one write.
 */
import { useCallback, useRef, useState } from "react";
import { isOfflineFailure, isUnauthorizedFailure, saveWord } from "../services/wordLookupService";

export type SaveWordState = "idle" | "saving" | "saved" | "error" | "offline" | "unauthorized";

export type UseSaveWordResult = {
  state: SaveWordState;
  save: () => void;
};

export function useSaveWord(wordId: string | null, saveAllowed: boolean): UseSaveWordResult {
  const [state, setState] = useState<SaveWordState>("idle");
  const inFlight = useRef(false);

  const save = useCallback(() => {
    if (wordId === null || !saveAllowed) return;
    if (inFlight.current || state === "saved") return;
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setState("offline");
      return;
    }

    inFlight.current = true;
    setState("saving");
    saveWord(wordId)
      .then(() => setState("saved"))
      .catch((error: unknown) => {
        if (isUnauthorizedFailure(error)) setState("unauthorized");
        else setState(isOfflineFailure(error) ? "offline" : "error");
      })
      .finally(() => {
        inFlight.current = false;
      });
  }, [wordId, saveAllowed, state]);

  return { state, save };
}
