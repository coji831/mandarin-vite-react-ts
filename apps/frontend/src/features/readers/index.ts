/**
 * @file index.ts
 * @description Barrel exports for the readers feature.
 * Phase D1: Audio migrated to the shared AudioManager — useAudioPlayer +
 *   usePassageAudio removed (use useAudioManager + the readers-owned passage
 *   audio behavior); the readers audioStore was replaced by the shared
 *   `shared/store/audioStore.ts` presentational store.
 * Phase 0 (TTS detachment): the passage audio behavior moved INTO this feature
 *   (`./audio`) so `shared/audio` stays feature-free; the audio/constants
 *   sub-barrels are re-exported here.
 * Phase 2 (candidates-as-data): the passage resolver is retired — `./audio`
 *   now builds the passage `AudioBehavior` contract (buildPassageAudioBehavior).
 */
export {
  ReadList,
  SentenceDisplay,
  ReadingView,
  PivotReadiness,
  CharacterSheet,
  TypingDrill,
} from "./components";
export type {
  ReadListProps,
  SentenceDisplayProps,
  ReadingViewProps,
  PassageDetail,
} from "./components";

// Hooks
export {
  usePassages,
  usePassageDetail,
  useAutoSaveProgress,
  useRecommendations,
  RECOMMENDATION_LIMIT,
  useFinishPassage,
  usePivotStatus,
  useWordLookup,
  useSaveWord,
  useRecordReveal,
  useReadList,
  useReadLevel,
  useCharacterDecomposition,
  useTypingDrill,
  usePassageOpenState,
  useCharacterSheet,
} from "./hooks";
export type { UseWordLookupResult, UseSaveWordResult } from "./hooks";

// Audio (Phase 0: readers-owned passage resolver — shared/audio stays feature-free)
export * from "./audio";

// Constants (Phase 0: fixes the pre-existing deep-import barrel bypass)
export { PLAYBACK_SPEEDS } from "./constants";
export type { PlaybackSpeed } from "./constants";

// Stores
export {
  useReadingStore,
  useRecommendationDismissStore,
  RECOMMENDATION_DISMISS_STORAGE_KEY,
  useReadLevelStore,
  READ_LEVEL_STORAGE_KEY,
} from "./stores";
export { READ_LEVELS, DEFAULT_READ_LEVEL, orderReadList, readListDetail } from "./utils/readList";
export { pickTypingWords, TYPING_WORD_LIMIT } from "./utils/typingDrill";
export type { TypingWord } from "./utils/typingDrill";
export type { ReadersMode } from "./stores";

// Services
export { fetchPassages, fetchPassageDetail, fetchPassageAudio } from "./services/passageService";
export { fetchCharacterDecomposition } from "./services/characterDecompositionService";
export { fetchWordLookup } from "./services/wordLookupService";
export { readingProgressService } from "./services/readingProgressService";

// Types
export type { SentenceData } from "./components";
export type {
  PassageSummary,
  AudioSource,
  SentenceAudioResult,
  SentenceAudioMap,
  PassageAudioResponse,
} from "./types";
export type { PassageDetailApiResponse, WordLookupResponse } from "./types/api";
export type { WordSource } from "./types";
