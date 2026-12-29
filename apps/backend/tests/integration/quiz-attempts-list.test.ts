/**
 * @file apps/backend/tests/integration/quiz-attempts-list.test.ts
 * @description DB-backed proof for Epic 53 / Story 53-4: `GET /v1/quiz/attempts` lists only completed attempts, newest
 *   `completedAt` first (not newest `createdAt`), at most 20. Rows are written directly under a fixture user.
 */
import crypto from "node:crypto";
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { prisma } from "../../src/shared/infrastructure/database/client.js";
import { checkDatabase, disconnectDatabase } from "./helpers/db.js";
import { QuizRepository } from "../../src/modules/quiz/repositories/QuizRepository.js";

const db = await checkDatabase();
if (!db.available) {
  throw new Error(
    "Failed to reach the integration test database for the Story 53-4 quiz list suite",
  );
}

const userId = `quiz-list-${crypto.randomUUID()}`;
const repository = new QuizRepository();
const DAY = 86_400_000;
const BASE = Date.parse("2026-12-01T00:00:00.000Z");

beforeAll(async () => {
  await prisma.user.create({
    data: {
      id: userId,
      email: `${userId}@fixture.invalid`,
      passwordHash: "fixture-not-a-real-hash",
    },
  });
  // 22 completed attempts, created in one order and completed in another, plus one still in progress.
  for (let i = 0; i < 22; i += 1) {
    await prisma.quizAttempt.create({
      data: {
        userId,
        quizType: "cloze",
        createdAt: new Date(BASE + (21 - i) * DAY),
        completedAt: new Date(BASE + i * DAY),
        totalScore: i,
        maxScore: 20,
        passed: false,
      },
    });
  }
  await prisma.quizAttempt.create({
    data: { userId, quizType: "cloze", createdAt: new Date(BASE + 100 * DAY), completedAt: null },
  });
});

afterAll(async () => {
  await prisma.quizAttempt.deleteMany({ where: { userId } });
  await prisma.user.deleteMany({ where: { id: userId } });
  await disconnectDatabase();
});

describe("quiz attempt list on the real database (Epic 53 / Story 53-4)", () => {
  it("lists only completed attempts, newest completedAt first, at most 20", async () => {
    const rows = await repository.findQuizAttemptsByUser(userId);

    expect(rows).toHaveLength(20);
    expect(rows.every((row) => row.completedAt !== null)).toBe(true);
    const times = rows.map((row) => (row.completedAt as Date).getTime());
    expect(times).toEqual([...times].sort((a, b) => b - a));
    expect(times[0]).toBe(BASE + 21 * DAY);
    expect(times[19]).toBe(BASE + 2 * DAY);
  });
});
