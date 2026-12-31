/**
 * @file apps/backend/tests/integration/hsk-goal-repository.test.ts
 * @description The HSK goal store against a real database (Epic 55 / Story 55-2): nothing stored reads as null, a save
 *   creates the row, a second save replaces it (one row per learner), and a missing learner reads as null.
 */
import { randomUUID } from "node:crypto";
import { describe, it, expect, afterAll, beforeAll } from "vitest";
import { prisma } from "../../src/shared/infrastructure/database/client.js";
import { HskGoalRepository } from "../../src/modules/hsk-goal/repositories/HskGoalRepository.js";

describe("HskGoalRepository (database)", () => {
  const userId = randomUUID();
  const goals = new HskGoalRepository();

  beforeAll(async () => {
    await prisma.user.create({
      data: { id: userId, email: `${userId}@example.invalid`, passwordHash: "x" },
    });
  });

  afterAll(async () => {
    await prisma.hskGoal.deleteMany({ where: { userId } });
    await prisma.user.delete({ where: { id: userId } });
  });

  it("reads null for a learner with no goal and for a learner that does not exist", async () => {
    expect(await goals.find(userId)).toBeNull();
    expect(await goals.find(randomUUID())).toBeNull();
  });

  it("creates the goal on first save and reads it back", async () => {
    await goals.save(userId, 1);
    expect(await goals.find(userId)).toBe(1);
  });

  it("replaces the goal on a second save, keeping one row per learner", async () => {
    await goals.save(userId, 2);
    expect(await goals.find(userId)).toBe(2);
    expect(await prisma.hskGoal.count({ where: { userId } })).toBe(1);
  });
});
