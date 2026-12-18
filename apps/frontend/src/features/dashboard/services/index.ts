/**
 * @file services/index.ts
 * @description Barrel exports for dashboard feature services (re-exports only).
 */
export {
  TONE_GATE_REQUIRED_CODE,
  StudyQueueGatedError,
  isToneGateRequiredError,
  fetchStudyQueue,
} from "./studyQueueService";
