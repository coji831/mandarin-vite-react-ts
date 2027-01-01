/**
 * @file hooks/index.ts
 * @description Barrel for speaking-guardrail hooks (re-exports only).
 */
export { useSpeakingStatus } from "./useSpeakingStatus";
export { useLogSpeaking } from "./useLogSpeaking";
export { useSaveSpeakingTarget } from "./useSaveSpeakingTarget";
export { useSpeakingTargetSetting } from "./useSpeakingTargetSetting";
export type { UseSpeakingTargetSettingResult } from "./useSpeakingTargetSetting";
