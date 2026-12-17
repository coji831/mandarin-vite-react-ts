/**
 * @file apps/backend/src/modules/speech-scoring/index.ts
 * @description Speech-scoring module barrel exports (framework-agnostic surface only).
 */
export { SCORING_LATENCY_BUDGET_MS, TONE_SCORER } from "./constants.js";
export { NotConfiguredToneScorer } from "./services/NotConfiguredToneScorer.js";
export { ScoringLatencyExceededError, ScorerUnavailableError } from "./services/scorer-errors.js";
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
  SubmitSpeakingAttemptInput,
  ToneScorer,
  ToneScoringInput,
} from "./types/index.js";
