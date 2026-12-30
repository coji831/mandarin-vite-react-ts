/**
 * @file features/readers/constants/index.ts
 * @description Barrel exports for readers constants. Re-exports ONLY.
 * Phase 0 (TTS detachment): fixes the pre-existing barrel bypass — consumers
 * must import via the readers feature barrel, not deep `constants/audio`.
 * Story 39-4: render-mode predicates.
 */
export { PLAYBACK_SPEEDS } from "./audio";
export { READERS_COPY } from "./copy";
export type { PlaybackSpeed } from "./audio";
export { isReaderMode, showsPinyinTranscript, showsPills } from "./readerMode";
