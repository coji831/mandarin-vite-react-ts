/**
 * @file apps/backend/src/modules/assistant/repositories/AssistantFeedbackRepository.ts
 * @description Prisma-backed `AssistantFeedbackStore` (Epic 42 / Story 42-6). Services never touch
 *   Prisma directly; the feedback service depends on the `AssistantFeedbackStore` interface only.
 */

import { prisma } from "../../../shared/infrastructure/database/client.js";
import type { AssistantFeedbackStore, NewAssistantFeedbackRow } from "../types/feedback.js";

export class AssistantFeedbackRepository implements AssistantFeedbackStore {
  async create(row: NewAssistantFeedbackRow): Promise<{ id: string }> {
    try {
      const stored = await prisma.assistantFeedback.create({
        data: {
          userId: row.userId,
          explainId: row.explainId,
          note: row.note,
        },
        select: { id: true },
      });
      return { id: stored.id };
    } catch (error) {
      throw new Error("Failed to insert assistant feedback row", { cause: error });
    }
  }
}
