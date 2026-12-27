/**
 * @file features/focus/hooks/useFocus.ts
 * @description The learner's focus, everyday or HSK (Epic 51 / Story 51-1). A signed-in learner's focus is read from and
 *   saved to the server; a guest's focus is read from and saved to local storage and sends nothing.
 *
 * `setFocus` is ignored while the stored value is still loading. A failed save reverts to the previous focus and sets
 * `saveFailed`. A failed load keeps `everyday` and sets `loadFailed`.
 */
import { useCallback, useEffect, useState } from "react";
import type { Focus } from "@mandarin/shared-types";
import { fetchFocus, putFocus } from "../services/focusService";
import { DEFAULT_FOCUS, readGuestFocus, writeGuestFocus } from "../services/guestFocusStorage";

export interface UseFocusResult {
  focus: Focus;
  isLoading: boolean;
  loadFailed: boolean;
  saveFailed: boolean;
  setFocus: (next: Focus) => Promise<void>;
}

export function useFocus(isGuest: boolean): UseFocusResult {
  const [focus, setFocusState] = useState<Focus>(() =>
    isGuest ? readGuestFocus() : DEFAULT_FOCUS,
  );
  const [isLoading, setIsLoading] = useState(!isGuest);
  const [loadFailed, setLoadFailed] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);

  useEffect(() => {
    let active = true;
    if (isGuest) {
      setFocusState(readGuestFocus());
      setIsLoading(false);
      setLoadFailed(false);
      return () => {
        active = false;
      };
    }
    setIsLoading(true);
    setLoadFailed(false);
    fetchFocus()
      .then((stored) => {
        if (active) setFocusState(stored);
      })
      .catch(() => {
        if (active) setLoadFailed(true);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isGuest]);

  const setFocus = useCallback(
    async (next: Focus) => {
      if (isLoading) return;
      const previous = focus;
      setSaveFailed(false);
      setFocusState(next);
      if (isGuest) {
        writeGuestFocus(next);
        return;
      }
      try {
        setFocusState(await putFocus(next));
      } catch {
        setFocusState(previous);
        setSaveFailed(true);
      }
    },
    [focus, isGuest, isLoading],
  );

  return { focus, isLoading, loadFailed, saveFailed, setFocus };
}
