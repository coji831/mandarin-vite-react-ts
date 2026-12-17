/**
 * @file apps/backend/src/modules/tone-gate/services/tone-gate-attempt-errors.ts
 * @description Error types for the gate scoring orchestrator (Epic 31 / Story 31-4).
 */

/** The gate attempt submission does not fit the drill set (→ 400 VALIDATION_ERROR). */
export class ToneGateAttemptValidationError extends Error {
  constructor(message = "Invalid gate attempt submission") {
    super(message);
    this.name = "ToneGateAttemptValidationError";
  }
}
