/**
 * @file features/script-preference/hooks/useScriptPreference.ts
 * @description State and actions of the settings "Characters" card (Story 49-3). Offline, a
 * registered learner sends nothing; a guest can still switch.
 */
import { useCallback } from "react";
import { useOnlineStatus } from "features/audio-first";
import { useScriptStore } from "shared/store";

export interface UseScriptPreferenceResult {
  isTraditional: boolean;
  isLoading: boolean;
  isSaving: boolean;
  isMapLoading: boolean;
  isOffline: boolean;
  loadFailed: boolean;
  saveFailed: boolean;
  mapFailed: boolean;
  toggle: (traditional: boolean) => void;
  retryLoad: () => void;
  retryMap: () => void;
}

export function useScriptPreference(isGuest: boolean): UseScriptPreferenceResult {
  const online = useOnlineStatus();
  const state = useScriptStore();
  const { setScript, retryLoad: reload, loadMap } = state;
  const isOffline = !isGuest && !online;

  const toggle = useCallback(
    (traditional: boolean) => {
      if (isOffline) return;
      void setScript(traditional ? "traditional" : "simplified");
    },
    [isOffline, setScript],
  );

  const retryLoad = useCallback(() => {
    if (!isOffline) void reload();
  }, [isOffline, reload]);

  const retryMap = useCallback(() => void loadMap(), [loadMap]);

  const isTraditional = state.script === "traditional";

  return {
    isTraditional,
    isLoading: state.isLoading,
    isSaving: state.isSaving,
    isMapLoading: isTraditional && state.mapStatus === "loading",
    isOffline,
    loadFailed: state.loadFailed,
    saveFailed: state.saveFailed,
    mapFailed: isTraditional && state.mapStatus === "failed",
    toggle,
    retryLoad,
    retryMap,
  };
}
