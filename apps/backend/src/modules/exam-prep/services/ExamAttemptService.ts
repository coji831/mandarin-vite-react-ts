/**
 * @file apps/backend/src/modules/exam-prep/services/ExamAttemptService.ts
 * @description Persists a scored mock for a registered user and lists their history (Epic 46 /
 *   Story 46-5). The controller never calls it for a guest, so no guest-keyed row exists. A failed write never loses the score: it
 *   resolves to `{ saved: false, retryable: true }` so the caller can still return the result.
 */
import { createLogger } from "../../../shared/utils/logger.js";
import {
  EXAM_HISTORY_LIMIT,
  type ExamAttemptStore,
  type ExamAttemptView,
  type ExamPersistence,
  type MockScore,
} from "../types/index.js";

const logger = createLogger("ExamAttemptService");

export class ExamAttemptService {
  constructor(private readonly store: ExamAttemptStore) {}

  async record(userId: string, score: MockScore): Promise<ExamPersistence> {
    try {
      await this.store.create({
        userId,
        level: score.level,
        part: score.part,
        score: score.correct,
        total: score.total,
      });
      return { saved: true, retryable: false };
    } catch (error) {
      logger.error("Failed to save exam attempt", error);
      return { saved: false, retryable: true };
    }
  }

  history(userId: string): Promise<ExamAttemptView[]> {
    return this.store.listByUser(userId, EXAM_HISTORY_LIMIT);
  }
}
