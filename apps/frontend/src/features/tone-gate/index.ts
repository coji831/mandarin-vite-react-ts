/**
 * @file features/tone-gate/index.ts
 * @description Consumer-facing barrel for the tone-gate feature (Epic 31 Story
 * 31-8; re-exports only). The route container consumes the wizard and the
 * provider slot adapter; the goal router reads the server pass state through
 * `getToneGateStatus` (Story 31-9); tests consume the storage key and copy
 * constants.
 */
export { ToneGateWizard, PitchRecorderSlot } from "./components";
export type { ToneGateWizardProps } from "./components";
export { getToneGateDrills, getToneGateStatus } from "./services/toneGateService";
export {
  TONE_GATE_STORAGE_KEY,
  clearToneGateProgress,
  readToneGateProgress,
  saveToneGateProgress,
} from "./services/toneGateStorage";
export {
  TONE_GATE_STEP_COUNT,
  PASS_TITLE,
  FAIL_TITLE,
  IN_PROGRESS_TITLE,
  RETRY_LAST_DRILL_LABEL,
  SELF_CHECK_TITLE,
  EMPTY_DRILLS_TITLE,
  drillPositionLabel,
} from "./constants";
export type {
  DrillRecorderSlot,
  DrillRecorderSlotProps,
  ToneGateDrill,
  ToneGateProgress,
} from "./types";
