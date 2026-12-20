/**
 * @file apps/backend/src/modules/assistant/types/feedback.ts
 * @description Internal seam types for assistant feedback (Epic 42 / Story 42-6). Feedback is
 *   written only for authenticated users (D4); the service depends on these interfaces only.
 */

/** Maximum length of a feedback `note`, in characters after trimming (story 42-6). */
export const FEEDBACK_NOTE_MAX_LENGTH = 500;

/** Maximum length of an `explainId` accepted at the boundary. */
export const FEEDBACK_EXPLAIN_ID_MAX_LENGTH = 64;

/** One `AssistantFeedback` row to insert. The user id always comes from the authenticated request. */
export interface NewAssistantFeedbackRow {
  userId: string;
  explainId: string;
  note: string | null;
}

/** Data access seam for `AssistantFeedback`. Implemented by `AssistantFeedbackRepository`. */
export interface AssistantFeedbackStore {
  /** Insert one feedback row and return its id. */
  create(row: NewAssistantFeedbackRow): Promise<{ id: string }>;
}
