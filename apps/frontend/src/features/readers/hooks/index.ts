/**
 * @file index.ts
 * @description Barrel exports for readers feature hooks.
 * Epic 54 / Story 54-3: the reader's hooks are `usePassageDetail`, `useAutoSaveProgress`,
 * `useWordLookup`, `useSaveWord`, `useRecordReveal` and `useFinishPassage`; Story 54-4 adds
 * `useCharacterDecomposition` for the character sheet.
 */
export { usePassages } from "./usePassages";
export { useReadList } from "./useReadList";
export { useReadLevel } from "./useReadLevel";
export { usePassageDetail } from "./usePassageDetail";
export { useAutoSaveProgress } from "./useAutoSaveProgress";
export { useReadingPosition } from "./useReadingPosition";
export type { UseReadingPositionOptions, UseReadingPositionResult } from "./useReadingPosition";
export { useWordLookup } from "./useWordLookup";
export type { WordLookupStatus, UseWordLookupResult } from "./useWordLookup";
export { useSaveWord } from "./useSaveWord";
export type { SaveWordState, UseSaveWordResult } from "./useSaveWord";
export { useRecommendations, RECOMMENDATION_LIMIT } from "./useRecommendations";
export { useRecordReveal } from "./useRecordReveal";
export { usePivotStatus } from "./usePivotStatus";
export type { PivotStatusState, UsePivotStatusResult } from "./usePivotStatus";
export { useCharacterDecomposition } from "./useCharacterDecomposition";
export type {
  CharacterDecompositionStatus,
  UseCharacterDecompositionResult,
} from "./useCharacterDecomposition";
export { useFinishPassage } from "./useFinishPassage";
export type { FinishStatus, UseFinishPassageResult } from "./useFinishPassage";
export { useTypingDrill } from "./useTypingDrill";
export type { TypingDrillStatus, UseTypingDrillResult } from "./useTypingDrill";
export { usePassageOpenState } from "./usePassageOpenState";
export type { UsePassageOpenStateResult } from "./usePassageOpenState";
export { useCharacterSheet } from "./useCharacterSheet";
export type { UseCharacterSheetResult, CharacterSheetState } from "./useCharacterSheet";
