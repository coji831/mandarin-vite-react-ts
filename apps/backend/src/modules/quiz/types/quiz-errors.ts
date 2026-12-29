/**
 * @file apps/backend/src/modules/quiz/types/quiz-errors.ts
 * @description Domain error classes for the Quiz module (Epic 35 / Story 35-4
 * review fixes F1/F4). The framework-agnostic service throws these; the Nest
 * controller maps them to 4xx envelopes instead of letting them fall into the
 * generic 500 catch.
 */

/**
 * Defense-in-depth validation failure on an answer payload (the controller
 * already validates the optional failed-item hints at the boundary).
 */
export class QuizAnswerValidationError extends Error {
  constructor() {
    super("Failed to validate quiz answer");
    this.name = "QuizAnswerValidationError";
  }
}

/** The quiz attempt addressed by an authenticated caller does not exist. */
export class QuizAttemptNotFoundError extends Error {
  constructor() {
    super("Failed to find quiz attempt");
    this.name = "QuizAttemptNotFoundError";
  }
}

/** The quiz attempt exists but belongs to a different user (IDOR guard). */
export class QuizAttemptForbiddenError extends Error {
  constructor() {
    super("Failed to access quiz attempt");
    this.name = "QuizAttemptForbiddenError";
  }
}

/** A sandhi drill result whose score or total is outside 0..total, or total outside 1..100 (Epic 53 / Story 53-1). */
export class InvalidSandhiDrillResultError extends Error {
  constructor() {
    super("Failed to create quiz attempt: sandhi drill result is out of range");
    this.name = "InvalidSandhiDrillResultError";
  }
}
