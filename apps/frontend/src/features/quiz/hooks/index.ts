/**
 * hooks/index.ts
 * Phase 1 Gate Quiz — Barrel exports for hooks
 */

export { useQuizEngine } from "./useQuizEngine";
export { useAnswerInput } from "./useAnswerInput";
export type { UseAnswerInputResult } from "./useAnswerInput";
export { useAudioPlayer } from "./useAudioPlayer";
export type { UseAudioPlayerOptions } from "./useAudioPlayer";
export { useClozeQuestion } from "./useClozeQuestion";
export { useDictationQuestion } from "./useDictationQuestion";
export { useToneJudgmentQuestion } from "./useToneJudgmentQuestion";
export { useSentenceBuilderQuestion } from "./useSentenceBuilderQuestion";
export { useComprehensionQuestion } from "./useComprehensionQuestion";
export { useIMEQuestionView } from "./useIMEQuestionView";
export { useQuizWindowExpiry } from "./useQuizWindowExpiry";
export type { UseQuizWindowExpiryResult } from "./useQuizWindowExpiry";
