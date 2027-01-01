/**
 * @file hooks/index.ts
 * @description Barrel for speaking-guardrail hooks (re-exports only).
 */
export { useSpeakingStatus } from "./useSpeakingStatus";
export { useLogSpeaking } from "./useLogSpeaking";
export { usePromptTimer } from "./usePromptTimer";
export { useCompletionChime } from "./useCompletionChime";
export { useSaveSpeakingTarget } from "./useSaveSpeakingTarget";
export { useExternalLogForm } from "./useExternalLogForm";
export type { UseExternalLogFormResult } from "./useExternalLogForm";
export { useSpeakingTargetSetting } from "./useSpeakingTargetSetting";
export type { UseSpeakingTargetSettingResult } from "./useSpeakingTargetSetting";
export { useBelowPaceNudge } from "./useBelowPaceNudge";
export { useSpeakingPrompt } from "./useSpeakingPrompt";
