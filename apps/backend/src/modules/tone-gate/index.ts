/**
 * @file apps/backend/src/modules/tone-gate/index.ts
 * @description Tone-gate module barrel exports (framework-agnostic surface only).
 */
export { ToneGateService } from "./services/ToneGateService.js";
export { ToneGateOrchestrator } from "./services/ToneGateOrchestrator.js";
export { ToneGateAttemptValidationError } from "../speech-scoring/services/scorer-errors.js";
export type { GateAttemptInput, ToneGateDrillDto, ToneGateStatusDto } from "./types/index.js";
