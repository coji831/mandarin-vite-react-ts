/**
 * @file features/speaking/index.ts
 * @description Consumer-facing barrel for the speaking practice feature
 * (Epic 31 Story 31-7; re-exports only). The route container consumes the
 * surface; tests and the goal/link surfaces consume the service, constants and
 * types through this barrel.
 */
export { SpeakingSurface } from "./components";
export {
  getSpeakingPrompts,
  mapSpeakingPrompts,
  submitSpeakingAttempt,
  mapSpeakingError,
  buildTargetContour,
  parseTonePattern,
  splitSyllables,
} from "./services/speakingService";
export type { SubmitSpeakingAttemptInput } from "./services/speakingService";
export { useSpeakingSession } from "./hooks";
export type { UseSpeakingSessionResult } from "./hooks";
export {
  DEFAULT_SPEAKING_FORMAT,
  SPEAKING_FORMAT_VALUES,
  parseSpeakingFormat,
  speakingEyebrow,
  EMPTY_PROMPTS_TITLE,
  QUOTA_EXHAUSTED_TITLE,
  SCORE_LABEL,
  SCORE_FEEDBACK_LABEL,
} from "./constants";
export type {
  SpeakingAttemptResponse,
  SpeakingFormat,
  SpeakingPrimaryAction,
  SpeakingPrompt,
  SpeakingQuotaState,
  SpeakingScore,
} from "./types";
