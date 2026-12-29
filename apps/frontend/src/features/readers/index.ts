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
  WordPopover,
  AudioControlBar,
  PivotPreviewPanel,
  ImeDrill,
  PivotReadiness,
} from "./components";
export type {
  PivotPreviewPanelProps,
  ReadListProps,
  SentenceDisplayProps,
  ReadingViewProps,
  ReadingSurface,
  PassageDetail,
  AudioControlBarProps,
} from "./components";

// Page component — imported directly, not through components barrel
export { ReadersPage } from "../../pages/learn/readers/ReadersPage";

// Hooks
export {
  usePassages,
  usePassageDetail,
  useGeneratePassage,
  useAutoSaveProgress,
  useRecommendations,
  RECOMMENDATION_LIMIT,
  usePivotStatus,
  useImeDrill,
  useWordLookup,
  useReadList,
} from "./hooks";
export { pickDrillGlyph } from "./utils/imeDrill";
export type { UsePivotStatusResult, UseImeDrillResult } from "./hooks";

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
export type { ReadersMode } from "./stores";

// Services
export {
  fetchPassages,
  fetchPassageDetail,
  generatePassage,
  fetchPassageAudio,
} from "./services/passageService";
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
