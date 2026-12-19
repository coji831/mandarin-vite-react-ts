/**
 * @file stores/recommendationDismissStore.ts
 * @description Dismissed "Next to read" passage ids (Epic 39 / Story 39-7).
 *
 * A dedicated store, not a slice of `readingStore`: the reader store persists
 * only its coachmark flag, and a recommendation dismissal is a different concern
 * with a different key. The dismissed set is the only persisted state here, kept
 * in `localStorage` under `RECOMMENDATION_DISMISS_STORAGE_KEY`. When storage is
 * unavailable, zustand skips persistence and dismissal holds for the session.
 */
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

/** localStorage key for the dismissed passage id list. */
export const RECOMMENDATION_DISMISS_STORAGE_KEY = "pinyinpal.reader.recommendations.dismissed";

interface RecommendationDismissState {
  /** Passage ids the learner dismissed from the strip, in dismissal order. */
  dismissedPassageIds: string[];
  /** Remember a dismissal. Idempotent: a repeated id is stored once. */
  dismiss: (passageId: string) => void;
}

export const useRecommendationDismissStore = create<RecommendationDismissState>()(
  persist(
    (set, get) => ({
      dismissedPassageIds: [],
      dismiss: (passageId) => {
        if (get().dismissedPassageIds.includes(passageId)) return;
        set({ dismissedPassageIds: [...get().dismissedPassageIds, passageId] });
      },
    }),
    {
      name: RECOMMENDATION_DISMISS_STORAGE_KEY,
      storage: createJSONStorage(() => window.localStorage),
    },
  ),
);
