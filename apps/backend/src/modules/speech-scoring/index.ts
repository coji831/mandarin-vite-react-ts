/**
 * @file apps/backend/src/modules/speech-scoring/index.ts
 * @description Speech-scoring module barrel exports (framework-agnostic surface only).
 */
export { SCORING_LATENCY_BUDGET_MS, TONE_SCORER } from "./constants.js";
export { NotConfiguredToneScorer } from "./services/NotConfiguredToneScorer.js";
export {
  isUniqueConstraintError,
  ScoringAttemptRepository,
} from "./repositories/ScoringAttemptRepository.js";
export { toToneGateAttemptResponse } from "./services/attempt-response.js";
export { ScoringIdempotencyService } from "./services/ScoringIdempotencyService.js";
export {
  IdempotencyKeyConflictError,
  ScoringLatencyExceededError,
  ScorerUnavailableError,
  ToneGateAttemptValidationError,
} from "./services/scorer-errors.js";
export { SpeechScoringService } from "./services/SpeechScoringService.js";
export { SpeakingAttemptsService } from "./services/SpeakingAttemptsService.js";
export {
  applyThirdToneSandhi,
  applyYiBuSandhi,
  basePinyin,
  expectedSpokenTones,
  isNeutralTone,
  parseTonePattern,
  type ScoredTone,
} from "./services/tone-sandhi.js";
export type {
  EphemeralAudio,
  ScoringMode,
  SpeakingAttemptFormat,
  StoredAttemptStatus,
  StoredScoringAttempt,
  SubmitSpeakingAttemptInput,
  ToneScorer,
  ToneScoringInput,
} from "./types/index.js";
