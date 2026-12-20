/**
 * @file apps/backend/src/modules/assistant/services/AssistantFeedbackService.ts
 * @description Stores authenticated "report a mistake" feedback for an explain (Epic 42 / Story
 *   42-6, D4). The caller has already validated the body at the controller boundary and resolved
 *   the authenticated user id; this service only normalises the note and writes one row.
 */

import type { FeedbackRequest, FeedbackResponse } from "@mandarin/shared-types";
import type { AssistantFeedbackStore } from "../types/feedback.js";

export class AssistantFeedbackService {
  constructor(private readonly store: AssistantFeedbackStore) {}

  /** Store one feedback row for `userId`. An empty or whitespace-only note is stored as null. */
  async submit(userId: string, body: FeedbackRequest): Promise<FeedbackResponse> {
    const trimmedNote = body.note?.trim() ?? "";
    await this.store.create({
      userId,
      explainId: body.explainId,
      note: trimmedNote === "" ? null : trimmedNote,
    });
    return { accepted: true };
  }
}

export function createAssistantFeedbackService(
  store: AssistantFeedbackStore,
): AssistantFeedbackService {
  return new AssistantFeedbackService(store);
}
