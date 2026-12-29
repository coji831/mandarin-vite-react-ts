/**
 * @file apps/backend/src/modules/exam-prep/repositories/ExamAttemptRepository.ts
 * @description Prisma-backed `ExamAttemptStore` (Epic 46 / Story 46-5). Every query is keyed by a
 *   concrete `userId`; the service rejects an empty id before it gets here.
 */
import { prisma } from "../../../shared/infrastructure/database/client.js";
import type {
  ExamAttemptStore,
  ExamAttemptView,
  ExamPart,
  NewExamAttempt,
} from "../types/index.js";

export function scaledScoreOf(score: number, total: number): number {
  return total === 0 ? 0 : Math.round((score / total) * 100);
}

export class ExamAttemptRepository implements ExamAttemptStore {
  async create(attempt: NewExamAttempt): Promise<void> {
    try {
      await prisma.examAttempt.create({
        data: {
          userId: attempt.userId,
          level: attempt.level,
          part: attempt.part,
          score: attempt.score,
          total: attempt.total,
        },
      });
    } catch (error) {
      throw new Error("Failed to insert exam attempt row", { cause: error });
    }
  }

  async listByUser(userId: string, limit: number): Promise<ExamAttemptView[]> {
    try {
      const rows = await prisma.examAttempt.findMany({
        where: { userId },
        orderBy: { completedAt: "desc" },
        take: limit,
      });
      return rows.map((row) => ({
        id: row.id,
        level: row.level,
        part: row.part as ExamPart,
        score: row.score,
        total: row.total,
        scaledScore: scaledScoreOf(row.score, row.total),
        completedAt: row.completedAt.toISOString(),
      }));
    } catch (error) {
      throw new Error("Failed to read exam attempt rows", { cause: error });
    }
  }
}

/** The completed-exam times a study-activity reader needs (Epic 53 / Story 53-1). A read only. */
export class ExamAttemptTimeReader {
  /** The `completedAt` of one learner's mock exams in `[from, to)`, oldest first. */
  async completedTimesBetween(userId: string, from: Date, to: Date): Promise<Date[]> {
    const rows = await prisma.examAttempt.findMany({
      where: { userId, completedAt: { gte: from, lt: to } },
      select: { completedAt: true },
      orderBy: { completedAt: "asc" },
    });
    return rows.map((row) => row.completedAt);
  }

  /** The latest `completedAt` of one learner's mock exams, or null when there is none. */
  async latestCompletedTime(userId: string): Promise<Date | null> {
    const row = await prisma.examAttempt.findFirst({
      where: { userId },
      select: { completedAt: true },
      orderBy: { completedAt: "desc" },
    });
    return row ? row.completedAt : null;
  }
}
