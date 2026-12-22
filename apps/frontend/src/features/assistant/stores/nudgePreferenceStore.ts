/**
 * @file features/assistant/stores/nudgePreferenceStore.ts
 * @description Practice-nudge opt-in state (Epic 46 / Story 46-2). `load` reads the stored choice; `save` flips the
 * switch at once and reverts it when the PUT fails. In memory only: the server is the source of truth.
 */
import { create } from "zustand";
import { fetchNudgePreference, putNudgePreference } from "../services/nudgePreferenceService";

export type NudgePhase = "idle" | "loading" | "ready" | "saving";

export interface NudgePreferenceState {
  optedIn: boolean;
  phase: NudgePhase;
  loadFailed: boolean;
  saveFailed: boolean;
  load: () => Promise<void>;
  save: (optedIn: boolean, timeZone: string) => Promise<void>;
  reset: () => void;
}

const INITIAL = {
  optedIn: false,
  phase: "idle",
  loadFailed: false,
  saveFailed: false,
} as const;

export const useNudgePreferenceStore = create<NudgePreferenceState>((set, get) => ({
  ...INITIAL,
  load: async () => {
    set({ phase: "loading", loadFailed: false });
    try {
      const pref = await fetchNudgePreference();
      set({ optedIn: pref.optedIn, phase: "ready" });
    } catch {
      set({ phase: "ready", loadFailed: true });
    }
  },
  save: async (optedIn, timeZone) => {
    const previous = get().optedIn;
    set({ optedIn, phase: "saving", saveFailed: false });
    try {
      const saved = await putNudgePreference({ optedIn, timeZone });
      set({ optedIn: saved.optedIn, phase: "ready" });
    } catch {
      set({ optedIn: previous, phase: "ready", saveFailed: true });
    }
  },
  reset: () => set({ ...INITIAL }),
}));
