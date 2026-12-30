/**
 * @file types/index.ts
 * @description Shared types for the readers feature. Barrel only — re-exports, no definitions.
 * Story 21.4: Reading UI + LexicalHub Phase 1
 * Story 21.5: Audio Sync types
 * Story 39-4: ReaderMode
 */

export type { PassageSummary } from "./api";
export type { PassageDetail } from "../components/ReadingView";

// Audio types (Story 21.5)
export type {
  AudioSource,
  SentenceAudioResult,
  SentenceAudioMap,
  PassageAudioResponse,
} from "./audio";

// The word a character sheet was opened from (Epic 54 / Story 54-4)
export type { WordSource } from "./wordSource";

// API response types
export type {
  ReaderMode,
  WordApiResponse,
  SentenceApiResponse,
  PassageDetailApiResponse,
  WordLookupResponse,
  PivotStatusResponse,
} from "./api";
