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
  type ExamPart,
  type ExamPersistence,
  type MockScore,
  type PredictionAttempt,
  type ScorePrediction,
} from "../types/index.js";
import { predictScores } from "./score-prediction.js";

const logger = createLogger("ExamAttemptService");

export class ExamAttemptService {
  constructor(private readonly store: ExamAttemptStore) {}

  /** One stored attempt per part of the mock, so history and per-part predictions keep their shape. */
  async record(userId: string, score: MockScore): Promise<ExamPersistence> {
    try {
      await Promise.all(
        score.parts.map((part) =>
          this.store.create({
            userId,
            level: score.level,
            part: part.part,
            score: part.correct,
            total: part.total,
          }),
        ),
      );
      return { saved: true, retryable: false };
    } catch (error) {
      logger.error("Failed to save exam attempt", error);
      return { saved: false, retryable: true };
    }
  }

  history(userId: string): Promise<ExamAttemptView[]> {
    return this.store.listByUser(userId, EXAM_HISTORY_LIMIT);
  }

  /** Prediction for one level from the learner's stored attempts (guests use `predictScores` directly). */
  async predict(userId: string, level: number): Promise<ScorePrediction> {
    const rows = await this.store.listByUser(userId, EXAM_HISTORY_LIMIT);
    const attempts: PredictionAttempt[] = rows
      .filter((row) => row.level === level)
      .map((row) => ({
        part: row.part as ExamPart,
        score: row.score,
        total: row.total,
        completedAt: row.completedAt,
      }));
    return predictScores(level, attempts);
  }
}
