/**
 * @file apps/backend/src/modules/quiz/repositories/QuizRepository.ts
 * Prisma-based data access for quiz attempts.
 */
import { prisma } from "../../../shared/infrastructure/database/client.js";
import type { QuizAttempt, QuizAttemptAnswer, Prisma } from "@prisma/client";
import type { ComprehensionPassage } from "../types/index.js";

export class QuizRepository {
  async createQuizAttempt({
    userId,
    quizType,
    phase,
    passageId,
    metadata,
  }: {
    userId: string;
    quizType: string;
    phase?: number | null;
    passageId?: string | null;
    metadata?: unknown;
  }): Promise<QuizAttempt> {
    return prisma.quizAttempt.create({
      data: { userId, quizType, phase, passageId, metadata: metadata as Prisma.InputJsonValue },
    });
  }

  async findQuizAttemptById(id: string): Promise<QuizAttempt | null> {
    return prisma.quizAttempt.findUnique({ where: { id } });
  }

  /**
   * The learner's completed quiz attempts, newest `completedAt` first, at most 20 (Epic 53 / Story 53-4). An attempt
   * still in progress is not listed.
   */
  async findQuizAttemptsByUser(userId: string): Promise<QuizAttempt[]> {
    return prisma.quizAttempt.findMany({
      where: { userId, completedAt: { not: null } },
      orderBy: { completedAt: "desc" },
      take: 20,
    });
  }

  async completeQuizAttempt(
    id: string,
    { totalScore, maxScore, passed }: { totalScore: number; maxScore: number; passed: boolean },
  ): Promise<QuizAttempt> {
    return prisma.quizAttempt.update({
      where: { id },
      data: { totalScore, maxScore, passed, completedAt: new Date() },
    });
  }

  async createQuizAttemptAnswer(
    data: Prisma.QuizAttemptAnswerCreateInput,
  ): Promise<QuizAttemptAnswer> {
    return prisma.quizAttemptAnswer.create({ data });
  }

  async findQuizAttemptAnswers(attemptId: string): Promise<QuizAttemptAnswer[]> {
    return prisma.quizAttemptAnswer.findMany({
      where: { attemptId },
      orderBy: { questionIndex: "asc" },
    });
  }

  /**
   * Find the latest quiz attempt for a user by quiz type.
   * Returns the most recent attempt (ordered by createdAt desc).
   * @param userId - User ID
   * @param quizType - Quiz type string (e.g., "comprehension", "qualification")
   */
  async findQuizAttemptByUserAndType(
    userId: string,
    quizType: string,
  ): Promise<QuizAttempt | null> {
    return prisma.quizAttempt.findFirst({
      where: { userId, quizType },
      orderBy: { createdAt: "desc" },
    });
  }

  /**
   * Load the passage behind a comprehension quiz attempt (Epic 35 / Story
   * 35-11) so the service can re-derive the server-generated questions and
   * grade a typed answer against the strategy's `acceptedAnswers`.
   */
  async findPassageById(id: string): Promise<ComprehensionPassage | null> {
    const row = await prisma.passage.findUnique({
      where: { id },
      select: { id: true, content: true },
    });
    if (!row) return null;
    return {
      id: row.id,
      content: row.content as ComprehensionPassage["content"],
    };
  }
}
