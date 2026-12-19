/**
 * @file apps/backend/src/modules/speaking-guardrail/index.ts
 * @description Speaking guardrail module barrel (framework-agnostic surface only).
 */
export { SpeakingGuardrailService } from "./services/SpeakingGuardrailService.js";
export { SpeakingGuardrailRepository } from "./repositories/SpeakingGuardrailRepository.js";
export { SpeakingValidationError, type LogSpeakingInput } from "./types/index.js";
