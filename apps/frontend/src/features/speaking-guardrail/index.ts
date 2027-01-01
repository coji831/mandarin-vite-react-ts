/**
 * @file features/speaking-guardrail/index.ts
 * @description Consumer-facing barrel for the speaking guardrail data layer
 * (Epic 37 Stories 37-4, 37-5; re-exports only). Prompt page (37-6); settings land in 37-7; the speaking hub and log sheet (Epic 56 56-4).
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
export { SpeakingGauge } from "./components/SpeakingGauge";
export type { SpeakingGaugeProps } from "./components/SpeakingGauge";
export { SpeakingNudgeBanner } from "./components/SpeakingNudgeBanner";
export type { SpeakingNudgeBannerProps } from "./components/SpeakingNudgeBanner";
export { SpeakingPromptSurface } from "./components/SpeakingPromptSurface";
export type { SpeakingPromptSurfaceProps } from "./components/SpeakingPromptSurface";
export { SpeakingSettingsSection } from "./components/SpeakingSettingsSection";
export type { SpeakingSettingsSectionProps } from "./components/SpeakingSettingsSection";
export { SpeakingGuardrailPanel } from "./components/SpeakingGuardrailPanel";
export type { SpeakingGuardrailPanelProps } from "./components/SpeakingGuardrailPanel";
export { SpeakHub } from "./components/SpeakHub";
export type { SpeakHubProps } from "./components/SpeakHub";
export { SpeakingLogSheet } from "./components/SpeakingLogSheet";
export type { SpeakingLogSheetProps } from "./components/SpeakingLogSheet";
export { SPEAK_TITLE } from "./constants";
