/**
 * @file stores/readLevelStore.ts
 * @description The HSK level the read list shows, remembered on this device (Epic 54 /
 * Story 54-2; `chosen` added in Epic 55 / Story 55-9). A dedicated store so the choice survives a reload without
 * touching the reader's session state. `chosen` is false until the learner picks a level; until then the HSK goal
 * sets the default (`useReadLevel`). The persisted value is checked on load: anything that is not an HSK level falls
 * back to the default instead of reaching the chips.
 */
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { DEFAULT_READ_LEVEL, isReadLevel } from "../utils/readList";

/** localStorage key for the chosen read level. */
export const READ_LEVEL_STORAGE_KEY = "pinyinpal.read.level";

type ReadLevelState = {
  /** The HSK level the learner chose (1-6). Meaningful only when `chosen` is true. */
  level: number;
  /** True once the learner has chosen a level on this device. */
  chosen: boolean;
  /** Choose a level. A value that is not an HSK level is ignored. */
  setLevel: (level: number) => void;
};

export const useReadLevelStore = create<ReadLevelState>()(
  persist(
    (set) => ({
      level: DEFAULT_READ_LEVEL,
      chosen: false,
      setLevel: (level) => {
        if (!isReadLevel(level)) return;
        set({ level, chosen: true });
      },
    }),
    {
      name: READ_LEVEL_STORAGE_KEY,
      storage: createJSONStorage(() => window.localStorage),
      partialize: (state) => ({ level: state.level, chosen: state.chosen }),
      merge: (persisted, current) => {
        const stored = persisted as { level?: unknown; chosen?: unknown } | undefined;
        if (!isReadLevel(stored?.level)) return { ...current, level: current.level, chosen: false };
        // Only a choice is ever written, so a stored level without the flag predates it and counts as chosen.
        const chosen = stored?.chosen === undefined ? true : stored.chosen === true;
        return { ...current, level: stored.level, chosen };
      },
    },
  ),
);
