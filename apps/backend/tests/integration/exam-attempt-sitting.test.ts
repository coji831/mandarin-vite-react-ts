/**
 * @file apps/backend/tests/integration/exam-attempt-sitting.test.ts
 * @description Story 55-5: `ExamAttemptRepository` on the test database. A sitting's part rows share a sitting id
 *   and completion time and round-trip their misses (topic and both answers, `null` where unanswered or untagged);
 *   the history cursor (`before`) is strict; one sitting is read only by its owner; a legacy row written before
 *   55-5 reads with a null sitting and null misses. The suite creates one synthetic learner and deletes it (its
 *   exam rows cascade) in `afterAll`.
 */

import "reflect-metadata";
import crypto from "node:crypto";
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { prisma } from "../../src/shared/infrastructure/database/client.js";
import { ExamAttemptRepository } from "../../src/modules/exam-prep/repositories/ExamAttemptRepository.js";
import { checkDatabase, disconnectDatabase } from "./helpers/db.js";

const db = await checkDatabase();
if (!db.available) {
  throw new Error(
    "Failed to reach the integration test database for the Story 55-5 exam attempt suite",
  );
}

const userId = crypto.randomUUID();
const otherUserId = crypto.randomUUID();
const sittingId = crypto.randomUUID();
const laterSittingId = crypto.randomUUID();
const EARLY = new Date("2026-12-20T10:00:00.000Z");
const LATE = new Date("2026-12-30T10:00:00.000Z");

const repo = new ExamAttemptRepository();
let legacyRowId = "";

beforeAll(async () => {
  for (const id of [userId, otherUserId]) {
    await prisma.user.create({
      data: { id, email: `exam-55-5-${id}@example.test`, passwordHash: "not-used" },
    });
  }
  await repo.create({
    userId,
    level: 1,
    part: "listening",
    score: 15,
    total: 20,
    sittingId,
    completedAt: LATE,
    misses: [
      {
        itemId: "listening:w1",
        topic: "telling the time",
        selectedOptionId: "b",
        correctOptionId: "a",
      },
      { itemId: "listening:w2", topic: null, selectedOptionId: null, correctOptionId: "c" },
    ],
  });
  await repo.create({
    userId,
    level: 1,
    part: "reading",
    score: 12,
    total: 20,
    sittingId,
    completedAt: LATE,
    misses: [],
  });
  await repo.create({
    userId,
    level: 1,
    part: "reading",
    score: 9,
    total: 20,
    sittingId: laterSittingId,
    completedAt: EARLY,
    misses: [],
  });
  const legacy = await prisma.examAttempt.create({
    data: {
      userId,
      level: 1,
      part: "listening",
      score: 4,
      total: 20,
      completedAt: new Date("2026-12-01T10:00:00.000Z"),
    },
  });
  legacyRowId = legacy.id;
  await repo.create({
    userId: otherUserId,
    level: 1,
    part: "reading",
    score: 20,
    total: 20,
    sittingId: crypto.randomUUID(),
    completedAt: LATE,
    misses: [],
  });
});

afterAll(async () => {
  await prisma.user.deleteMany({ where: { id: { in: [userId, otherUserId] } } });
  await disconnectDatabase();
});

describe("ExamAttemptRepository sittings (Story 55-5)", () => {
  it("returns the part rows of a sitting with their shared sitting id and round-tripped misses", async () => {
    const rows = await repo.listBySitting(userId, sittingId);
    expect(rows).toHaveLength(2);
    expect(new Set(rows.map((row) => row.sittingId))).toEqual(new Set([sittingId]));
    const listening = rows.find((row) => row.part === "listening");
    expect(listening?.misses).toEqual([
      {
        itemId: "listening:w1",
        topic: "telling the time",
        selectedOptionId: "b",
        correctOptionId: "a",
      },
      { itemId: "listening:w2", topic: null, selectedOptionId: null, correctOptionId: "c" },
    ]);
  });

  it("reads history newest first and strictly before the cursor", async () => {
    const newest = await repo.listByUser(userId, { take: 10 });
    expect(newest.map((row) => row.completedAt)).toEqual([
      LATE.toISOString(),
      LATE.toISOString(),
      EARLY.toISOString(),
      "2026-12-01T10:00:00.000Z",
    ]);
    const before = await repo.listByUser(userId, { take: 10, before: LATE });
    expect(before.map((row) => row.sittingId)).toEqual([laterSittingId, null]);
  });

  it("gives a legacy row a null sitting and null misses", async () => {
    const rows = await repo.listBySitting(userId, legacyRowId);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ sittingId: null, misses: null });
  });

  it("never returns another learner's sitting", async () => {
    expect(await repo.listBySitting(userId, sittingId)).toHaveLength(2);
    const foreign = await repo.listBySitting(otherUserId, sittingId);
    expect(foreign).toHaveLength(0);
  });
});
