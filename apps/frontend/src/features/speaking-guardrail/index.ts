/**
 * @file features/speaking-guardrail/index.ts
 * @description Consumer-facing barrel for the speaking guardrail data layer
 * (Epic 37 Stories 37-4, 37-5; re-exports only). Settings section (37-7); the speaking hub and log sheet (Epic 56 56-4);
 * the prompt screen and the later state (56-5).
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
export { SpeakingSettingsSection } from "./components/SpeakingSettingsSection";
export type { SpeakingSettingsSectionProps } from "./components/SpeakingSettingsSection";
export { SpeakHub } from "./components/SpeakHub";
export type { SpeakHubProps } from "./components/SpeakHub";
export { SpeakingLogSheet } from "./components/SpeakingLogSheet";
export type { SpeakingLogSheetProps } from "./components/SpeakingLogSheet";
export { SpeakPrompt } from "./components/SpeakPrompt";
export type { SpeakPromptProps } from "./components/SpeakPrompt";
export { SpeakLaterView } from "./components/SpeakLaterView";
export { useCurrentPrompt } from "./hooks/useCurrentPrompt";
export { CLOSE_LABEL, SPEAK_TITLE } from "./constants";
