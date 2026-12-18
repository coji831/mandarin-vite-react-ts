/**
 * @file types/index.ts
 * @description Barrel exports for Quiz module types
 *
 * Only re-exports — no inline definitions.
 */

export type { ComprehensionPassage, QuizStrategy } from "./quiz";
export {
  QuizAnswerValidationError,
  QuizAttemptForbiddenError,
  QuizAttemptNotFoundError,
} from "./quiz-errors";
