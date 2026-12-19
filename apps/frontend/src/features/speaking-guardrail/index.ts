/**
 * @file features/speaking-guardrail/index.ts
 * @description Consumer-facing barrel for the speaking guardrail data layer
 * (Epic 37 Story 37-4; re-exports only). UI lands in 37-5..37-7.
 */
export { useSpeakingStatus, useLogSpeaking } from "./hooks";
export {
  fetchSpeakingStatus,
  postSpeakingLog,
  putSpeakingTarget,
} from "./services/speakingGuardrailService";
export {
  addGuestSpeakingLog,
  getGuestSpeakingLogs,
  getGuestWeekMinutes,
  clearGuestSpeakingLogs,
} from "./stores/guestSpeakingStore";
export {
  enqueuePendingLog,
  listPendingLogs,
  removePendingLog,
  flushPendingLogs,
} from "./stores/pendingLogQueue";
export type * from "./types";
