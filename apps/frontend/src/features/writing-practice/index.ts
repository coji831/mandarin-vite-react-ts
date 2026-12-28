/**
 * @file features/writing-practice/index.ts
 * @description Consumer-facing barrel for the writing-practice feature (re-exports only). Epic 51 / Story 51-7 adds
 *   the freehand overlay and the trace cycle hook, which the daily run's write step reuses.
 */
export { TraceWizard } from "./components";
export { TraceOverlay } from "./components/TraceOverlay/TraceOverlay";
export type { TraceOverlayProps } from "./components/TraceOverlay/TraceOverlay";
export { useTraceCycle } from "./hooks";
export type { UseTraceCycleResult } from "./hooks";
export { rateHandwriting } from "./services/handwritingService";
export { SUBSET_CHARACTERS, resolveSubsetCharacter } from "./constants/subset";
export type { TracePoint, TraceStroke } from "./types";
