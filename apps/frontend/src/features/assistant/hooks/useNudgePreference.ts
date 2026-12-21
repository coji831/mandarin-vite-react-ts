/**
 * @file features/assistant/hooks/useNudgePreference.ts
 * @description Settings "Practice nudges" logic (Epic 46 / Story 46-2). A signed-in learner reads the stored choice
 * on mount; a guest sends no request. A toggle sends `{ optedIn, timeZone }` with the browser's IANA zone; offline,
 * nothing is sent.
 */
import { useCallback, useEffect } from "react";
import { useOnlineStatus } from "features/audio-first";
import { useNudgePreferenceStore } from "../stores/nudgePreferenceStore";

export interface UseNudgePreferenceResult {
  optedIn: boolean;
  isLoading: boolean;
  isSaving: boolean;
  isOffline: boolean;
  loadFailed: boolean;
  saveFailed: boolean;
  toggle: (next: boolean) => void;
  retryLoad: () => void;
}

export function useNudgePreference(isGuest: boolean): UseNudgePreferenceResult {
  const online = useOnlineStatus();
  const { optedIn, phase, loadFailed, saveFailed, load, save } = useNudgePreferenceStore();

  useEffect(() => {
    if (isGuest) return;
    void useNudgePreferenceStore.getState().load();
  }, [isGuest]);

  const toggle = useCallback(
    (next: boolean) => {
      if (isGuest || !online) return;
      const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      void save(next, timeZone);
    },
    [isGuest, online, save],
  );

  const retryLoad = useCallback(() => {
    if (!online) return;
    void load();
  }, [online, load]);

  return {
    optedIn,
    isLoading: phase === "loading",
    isSaving: phase === "saving",
    isOffline: !online,
    loadFailed,
    saveFailed,
    toggle,
    retryLoad,
  };
}
