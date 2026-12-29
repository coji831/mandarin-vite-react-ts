/**
 * @file apps/backend/tests/integration/sandhi-drill-attempt.test.ts
 * @description DB-backed proof for Epic 53 / Story 53-1: a finished sandhi drill is stored as one completed QuizAttempt
 *   with its score, total and pass result, and records quiz_completed. The real QuizRepository writes the row; the
 *   progression and review services are fakes, and the activity service is a spy.
 */
import crypto from "node:crypto";
import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import { prisma } from "../../src/shared/infrastructure/database/client.js";
import { checkDatabase, disconnectDatabase } from "./helpers/db.js";
import { QuizService } from "../../src/modules/quiz/services/QuizService.js";
import { QuizRepository } from "../../src/modules/quiz/repositories/QuizRepository.js";
import { InvalidSandhiDrillResultError } from "../../src/modules/quiz/types/quiz-errors.js";

const db = await checkDatabase();
if (!db.available) {
  throw new Error(
    "Failed to reach the integration test database for the Story 53-1 sandhi drill suite",
  );
}

const userId = `sandhi-drill-${crypto.randomUUID()}`;
const activity = { record: vi.fn() };
const service = new QuizService(
  new QuizRepository() as never,
  { updatePhaseGate: vi.fn() } as never,
  activity as never,
  { recordRating: vi.fn() } as never,
);

beforeAll(async () => {
  await prisma.user.create({
    data: {
      id: userId,
      email: `${userId}@fixture.invalid`,
      passwordHash: "fixture-not-a-real-hash",
    },
  });
});

afterAll(async () => {
  await prisma.quizAttempt.deleteMany({ where: { userId } });
  await prisma.user.deleteMany({ where: { id: userId } });
  await disconnectDatabase();
});

describe("sandhi drill attempt on the real database (Epic 53 / Story 53-1)", () => {
  it("stores a completed sandhi-drill attempt with its score, total and pass result", async () => {
    activity.record.mockClear();

    const attempt = await service.createSandhiDrillAttempt(userId, {
      score: 7,
      total: 10,
      metadata: { ruleScores: { "3-3-sandhi": { correct: 7, total: 10 } } },
    });

    const row = await prisma.quizAttempt.findUniqueOrThrow({ where: { id: attempt.id } });
    expect(row).toMatchObject({
      userId,
      quizType: "sandhi-drill",
      totalScore: 7,
      maxScore: 10,
      passed: true,
    });
    expect(row.completedAt).not.toBeNull();
    expect(activity.record).toHaveBeenCalledWith(userId, {
      type: "quiz_completed",
      payload: {
        quizType: "sandhi-drill",
        passed: true,
        totalScore: 7,
        maxScore: 10,
        accuracy: 0.7,
      },
    });
  });

  it("refuses an out-of-range result and stores nothing", async () => {
    const before = await prisma.quizAttempt.count({ where: { userId } });

    await expect(
      service.createSandhiDrillAttempt(userId, { score: 11, total: 10 }),
    ).rejects.toBeInstanceOf(InvalidSandhiDrillResultError);

    expect(await prisma.quizAttempt.count({ where: { userId } })).toBe(before);
  });
});
