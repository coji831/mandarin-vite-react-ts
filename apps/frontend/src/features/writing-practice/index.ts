/**
 * @file features/writing-practice/index.ts
 * @description Consumer-facing barrel for the writing-practice feature (re-exports only).
 */
export { TraceWizard } from "./components";
export { rateHandwriting } from "./services/handwritingService";
export { SUBSET_CHARACTERS, resolveSubsetCharacter } from "./constants/subset";
