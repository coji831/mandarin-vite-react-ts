/**
 * @file stores/readLevelStore.ts
 * @description The HSK level the read list shows, remembered on this device (Epic 54 /
 * Story 54-2). A dedicated store so the choice survives a reload without touching the
 * reader's session state. The persisted value is checked on load: anything that is not
 * an HSK level falls back to the default instead of reaching the chips.
 */
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { DEFAULT_READ_LEVEL, isReadLevel } from "../utils/readList";

/** localStorage key for the chosen read level. */
export const READ_LEVEL_STORAGE_KEY = "pinyinpal.read.level";

type ReadLevelState = {
  /** The HSK level the list shows (1-6). */
  level: number;
  /** Choose a level. A value that is not an HSK level is ignored. */
  setLevel: (level: number) => void;
};

export const useReadLevelStore = create<ReadLevelState>()(
  persist(
    (set) => ({
      level: DEFAULT_READ_LEVEL,
      setLevel: (level) => {
        if (!isReadLevel(level)) return;
        set({ level });
      },
    }),
    {
      name: READ_LEVEL_STORAGE_KEY,
      storage: createJSONStorage(() => window.localStorage),
      partialize: (state) => ({ level: state.level }),
      merge: (persisted, current) => {
        const stored = (persisted as { level?: unknown } | undefined)?.level;
        return { ...current, level: isReadLevel(stored) ? stored : current.level };
      },
    },
  ),
);
