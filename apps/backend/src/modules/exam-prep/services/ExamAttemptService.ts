/**
 * @file apps/backend/src/modules/exam-prep/services/ExamAttemptService.ts
 * @description Persists a scored mock for a registered user and reads their history (Epic 46 /
 *   Story 46-5; Epic 55 / Story 55-5). One submit is one sitting: its part rows share a sitting id and
 *   completion time and carry their misses. The controller never calls it for a guest, so no
 *   guest-keyed row exists. A failed write never loses the score: it resolves to
 *   `{ saved: false, retryable: true }` so the caller can still return the result.
 */
import { randomUUID } from "node:crypto";
import { createLogger } from "../../../shared/utils/logger.js";
import {
  EXAM_HISTORY_LIMIT,
  EXAM_PARTS,
  type ExamAttemptStore,
  type ExamAttemptView,
  type ExamPart,
  type ExamPersistence,
  type ExamSittingView,
  type MockScore,
  type PredictionAttempt,
  type ScorePrediction,
} from "../types/index.js";
import { buildSitting, groupBySitting, missesFor } from "./sitting-history.js";
import { predictScores } from "./score-prediction.js";

const logger = createLogger("ExamAttemptService");

/** One page of history: the flat part rows of its sittings, the sittings, and the cursor for the next page. */
export interface ExamHistoryPage {
  rows: ExamAttemptView[];
  sittings: ExamSittingView[];
  nextCursor: string | null;
}

export class ExamAttemptService {
  constructor(private readonly store: ExamAttemptStore) {}

  /** One stored row per part of the mock; the rows of one submit share a sitting id and completion time. */
  async record(userId: string, score: MockScore): Promise<ExamPersistence> {
    try {
      const sittingId = randomUUID();
      const completedAt = new Date();
      await Promise.all(
        score.parts.map((part) =>
          this.store.create({
            userId,
            level: score.level,
            part: part.part,
            score: part.correct,
            total: part.total,
            sittingId,
            completedAt,
            misses: missesFor(score.results, part.part),
          }),
        ),
      );
      return { saved: true, retryable: false };
    } catch (error) {
      logger.error("Failed to save exam attempt", error);
      return { saved: false, retryable: true };
    }
  }

  /**
   * One page of the learner's history, `limit` sittings at a time, newest first. The store is read
   * `(limit + 1) * parts` rows deep: a sitting has at most `parts` rows, so that is always enough to
   * know whether a further sitting exists. `before` is the `completedAt` of the last sitting shown.
   */
  async history(userId: string, query: { limit: number; before?: Date }): Promise<ExamHistoryPage> {
    const fetched = await this.store.listByUser(userId, {
      take: (query.limit + 1) * EXAM_PARTS.length,
      before: query.before,
    });
    const groups = groupBySitting(fetched);
    const page = groups.slice(0, query.limit);
    const sittings = page.map((group) => buildSitting(group.key, group.rows));
    const hasMore = groups.length > query.limit;
    const last = sittings[sittings.length - 1];
    return {
      rows: page.flatMap((group) => group.rows),
      sittings,
      nextCursor: hasMore && last ? last.completedAt : null,
    };
  }

  /** One past exam, whole mock, or `null` when the learner has no sitting with that id. */
  async sitting(userId: string, sittingKey: string): Promise<ExamSittingView | null> {
    const rows = await this.store.listBySitting(userId, sittingKey);
    if (rows.length === 0) return null;
    return buildSitting(sittingKey, rows);
  }

  /** Prediction for one level from the learner's stored attempts (guests use `predictScores` directly). */
  async predict(userId: string, level: number): Promise<ScorePrediction> {
    const rows = await this.store.listByUser(userId, { take: EXAM_HISTORY_LIMIT });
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
