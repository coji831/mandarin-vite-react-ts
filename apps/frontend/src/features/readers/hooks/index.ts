/**
 * @file index.ts
 * @description Barrel exports for readers feature hooks.
 * Epic 54 / Story 54-3: the reader's hooks are `usePassageDetail`, `useAutoSaveProgress`,
 * `useWordLookup`, `useSaveWord`, `useRecordReveal` and `useFinishPassage`.
 */
export { usePassages } from "./usePassages";
export { useReadList } from "./useReadList";
export { usePassageDetail } from "./usePassageDetail";
export { useAutoSaveProgress } from "./useAutoSaveProgress";
export { useWordLookup } from "./useWordLookup";
export type { WordLookupStatus, UseWordLookupResult } from "./useWordLookup";
export { useSaveWord } from "./useSaveWord";
export type { SaveWordState, UseSaveWordResult } from "./useSaveWord";
export { useRecommendations, RECOMMENDATION_LIMIT } from "./useRecommendations";
export { useRecordReveal } from "./useRecordReveal";
export { usePivotStatus } from "./usePivotStatus";
export type { PivotStatusState, UsePivotStatusResult } from "./usePivotStatus";
export { useFinishPassage } from "./useFinishPassage";
export type { FinishStatus, UseFinishPassageResult } from "./useFinishPassage";
