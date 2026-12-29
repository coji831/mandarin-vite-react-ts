/**
 * @file index.ts
 * @description Barrel exports for readers feature hooks.
 * Phase D1: usePassageAudio + useAudioPlayer removed — readers audio is now
 *   driven by the shared useAudioManager + the readers-owned passage audio
 *   behavior (features/readers/audio, Phase 0 TTS detachment).
 * Phase 2 (candidates-as-data): buildPassageAudioBehavior produces the
 *   AudioBehavior contract; the shared manager is a pure transport.
 */
export { usePassages } from "./usePassages";
export { useReadList } from "./useReadList";
export { usePassageDetail } from "./usePassageDetail";
export { useGeneratePassage } from "./useGeneratePassage";
export { useAutoSaveProgress } from "./useAutoSaveProgress";
export { useWordLookup } from "./useWordLookup";
export type { WordLookupStatus, UseWordLookupResult } from "./useWordLookup";
export { useSaveWord } from "./useSaveWord";
export type { SaveWordState, UseSaveWordResult } from "./useSaveWord";
export { useRecommendations, RECOMMENDATION_LIMIT } from "./useRecommendations";
export { usePivotStatus } from "./usePivotStatus";
export type { PivotStatusState, UsePivotStatusResult } from "./usePivotStatus";
export { useRecordReveal } from "./useRecordReveal";

export { useImeDrill } from "./useImeDrill";
export type { UseImeDrillResult, ImeDrillState, ImeDrillOutcome } from "./useImeDrill";
