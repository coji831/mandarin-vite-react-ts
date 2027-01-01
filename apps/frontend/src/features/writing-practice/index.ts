/**
 * @file features/writing-practice/index.ts
 * @description Consumer-facing barrel for the writing-practice feature (re-exports only). Epic 51 / Story 51-7 adds
 *   the freehand overlay and the trace cycle hook; Epic 55 / Story 55-11 adds the write and write-result frames.
 */
export { WritePracticeView, WriteResultView } from "./components";
export type { WritePracticeViewProps, WriteResultViewProps } from "./components";
export { TraceOverlay } from "./components/TraceOverlay/TraceOverlay";
export type { TraceOverlayProps } from "./components/TraceOverlay/TraceOverlay";
export { useCharacterFacts, useStrokeQuiz, useTraceCycle, useWritePractice } from "./hooks";
export type { UseTraceCycleResult, UseWritePracticeResult, WriteView } from "./hooks";
export { rateHandwriting } from "./services/handwritingService";
export {
  SUBSET_CHARACTERS,
  SUBSET_LEVEL_ONE,
  SUBSET_LEVEL_TWO,
  resolveSubsetCharacter,
  subsetForLevel,
} from "./constants/subset";
export type { WriteLevel } from "./constants/subset";
export { WRITE_TITLE } from "./constants/copy";
export type { CharacterFacts, TracePoint, TraceStroke, WriteOutcome } from "./types";
