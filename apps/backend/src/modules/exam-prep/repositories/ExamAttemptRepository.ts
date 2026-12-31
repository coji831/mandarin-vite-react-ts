/**
 * @file apps/backend/src/modules/exam-prep/repositories/ExamAttemptRepository.ts
 * @description Prisma-backed `ExamAttemptStore` (Epic 46 / Story 46-5, extended in Epic 55 / Story 55-5
 *   with the sitting id, the completion time shared by a sitting's parts, and the misses). Every query
 *   is keyed by a concrete `userId`; the service rejects an empty id before it gets here.
 */
import { prisma } from "../../../shared/infrastructure/database/client.js";
import type {
  ExamAttemptStore,
  ExamAttemptView,
  ExamMiss,
  ExamPart,
  NewExamAttempt,
} from "../types/index.js";

export function scaledScoreOf(score: number, total: number): number {
  return total === 0 ? 0 : Math.round((score / total) * 100);
}

/** Reads a stored misses JSON value; anything that is not an array of miss shapes is `null` (not recorded). */
function missesFromJson(value: unknown): ExamMiss[] | null {
  if (!Array.isArray(value)) return null;
  return value.map((entry) => {
    const miss = entry as Partial<ExamMiss>;
    return {
      itemId: String(miss.itemId),
      topic: typeof miss.topic === "string" ? miss.topic : null,
      selectedOptionId: typeof miss.selectedOptionId === "string" ? miss.selectedOptionId : null,
      correctOptionId: String(miss.correctOptionId),
    };
  });
}

function viewOf(row: {
  id: string;
  level: number;
  part: string;
  score: number;
  total: number;
  completedAt: Date;
  sittingId: string | null;
  misses: unknown;
}): ExamAttemptView {
  return {
    id: row.id,
    level: row.level,
    part: row.part as ExamPart,
    score: row.score,
    total: row.total,
    scaledScore: scaledScoreOf(row.score, row.total),
    completedAt: row.completedAt.toISOString(),
    sittingId: row.sittingId,
    misses: missesFromJson(row.misses),
  };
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
          sittingId: attempt.sittingId,
          completedAt: attempt.completedAt,
          misses: attempt.misses.map((miss) => ({
            itemId: miss.itemId,
            topic: miss.topic,
            selectedOptionId: miss.selectedOptionId,
            correctOptionId: miss.correctOptionId,
          })),
        },
      });
    } catch (error) {
      throw new Error("Failed to insert exam attempt row", { cause: error });
    }
  }

  async listByUser(
    userId: string,
    query: { take: number; before?: Date },
  ): Promise<ExamAttemptView[]> {
    try {
      const rows = await prisma.examAttempt.findMany({
        where: {
          userId,
          ...(query.before ? { completedAt: { lt: query.before } } : {}),
        },
        orderBy: [{ completedAt: "desc" }, { id: "desc" }],
        take: query.take,
      });
      return rows.map(viewOf);
    } catch (error) {
      throw new Error("Failed to read exam attempt rows", { cause: error });
    }
  }

  async listBySitting(userId: string, sittingKey: string): Promise<ExamAttemptView[]> {
    try {
      const rows = await prisma.examAttempt.findMany({
        where: { userId, OR: [{ sittingId: sittingKey }, { id: sittingKey }] },
        orderBy: [{ completedAt: "desc" }, { id: "desc" }],
      });
      return rows.map(viewOf);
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
