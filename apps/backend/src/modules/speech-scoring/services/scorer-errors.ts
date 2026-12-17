/**
 * @file apps/backend/src/modules/speech-scoring/services/scorer-errors.ts
 * @description Error types for the scoring seam (Epic 31 / Story 31-2).
 *
 * The controller maps these to the HTTP error contract:
 *   - `ScoringLatencyExceededError` → 504 `SPEECH_API_LATENCY_EXCEEDED`
 *   - `ScorerUnavailableError` → 503 `SCORER_UNAVAILABLE` (never a pass)
 */

/** The scorer did not produce a verdict within the latency budget (F-03). */
export class ScoringLatencyExceededError extends Error {
  constructor(budgetMs?: number) {
    super(
      budgetMs === undefined
        ? "Scoring exceeded the latency budget"
        : `Scoring exceeded the ${budgetMs} ms latency budget`,
    );
    this.name = "ScoringLatencyExceededError";
  }
}

/** The scorer is unavailable or failed; no verdict exists (no fallback pass). */
export class ScorerUnavailableError extends Error {
  constructor(message = "Speech scorer is unavailable") {
    super(message);
    this.name = "ScorerUnavailableError";
  }
}

/**
 * An `Idempotency-Key` already belongs to a different owner (Story 31-3).
 * Mapped by the controller to 400 `VALIDATION_ERROR` — the stored result is
 * never returned across owners.
 */
export class IdempotencyKeyConflictError extends Error {
  constructor(message = "Idempotency key belongs to another owner") {
    super(message);
    this.name = "IdempotencyKeyConflictError";
  }
}
