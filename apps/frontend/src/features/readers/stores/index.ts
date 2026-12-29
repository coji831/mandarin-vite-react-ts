/**
 * @file stores/index.ts
 * @description Barrel exports for readers feature stores.
 * Phase 4: Reading session store.
 * Phase D1: The readers audioStore was migrated to the shared presentational
 *   store (`shared/store/audioStore.ts`) — no audio store here anymore.
 */
export { useReadingStore, COACHMARK_STORAGE_KEY } from "./readingStore";
export type { ReadersMode } from "./readingStore";
export {
  useRecommendationDismissStore,
  RECOMMENDATION_DISMISS_STORAGE_KEY,
} from "./recommendationDismissStore";
export { useReadLevelStore, READ_LEVEL_STORAGE_KEY } from "./readLevelStore";
