/**
 * @file apps/backend/tests/integration/progress-summary.test.ts
 * @description DB-backed proof for Epic 53 / Story 53-2: the Progress summary over the real seed and real rows. A study
 *   action just before Monday 00:00 local is last week and one just after is this week; "reviews" counts ratings only;
 *   counts match the seed, and a word tagged at two levels is counted once. The expected totals are read from the
 *   seeded database here, not hard-coded.
 */
import crypto from "node:crypto";
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { prisma } from "../../src/shared/infrastructure/database/client.js";
import { checkDatabase, disconnectDatabase } from "./helpers/db.js";
import { ProgressSummaryService } from "../../src/modules/progress/services/ProgressSummaryService.js";
import { ProgressSummaryRepository } from "../../src/modules/progress/repositories/ProgressSummaryRepository.js";
import { StudyActivityReader } from "../../src/modules/progress/services/StudyActivityReader.js";
import { ActivityStudyReads } from "../../src/modules/activity/services/ActivityStudyReads.js";
import { ExamAttemptTimeReader } from "../../src/modules/exam-prep/repositories/ExamAttemptRepository.js";
import { ReadingSessionTimeReader } from "../../src/modules/readers/repositories/ReadingSessionTimeReader.js";

const db = await checkDatabase();
if (!db.available) {
  throw new Error("Failed to reach the integration test database for the Story 53-2 summary suite");
}

const userId = `progress-summary-${crypto.randomUUID()}`;
// Wed 2026-12-30 12:00 at UTC+7. Monday 2026-12-28 00:00 local is 2026-12-27T17:00:00Z.
const NOW = new Date("2026-12-30T05:00:00.000Z");
const OFFSET = 420;
const MONDAY_0000_LOCAL = new Date("2026-12-27T17:00:00.000Z");
const service = new ProgressSummaryService({
  repository: new ProgressSummaryRepository(),
  study: new StudyActivityReader({
    events: new ActivityStudyReads(),
    exams: new ExamAttemptTimeReader(),
    readings: new ReadingSessionTimeReader(),
  }),
  events: new ActivityStudyReads(),
});

let expectedWords = 0;
let expectedWriting = 0;
let oneWord = "";
let oneCharacter = "";

beforeAll(async () => {
  await prisma.user.create({
    data: {
      id: userId,
      email: `${userId}@fixture.invalid`,
      passwordHash: "fixture-not-a-real-hash",
    },
  });
  const words = await prisma.wordHskLevel.findMany({
    where: { hskLevel: 1 },
    select: { wordId: true },
  });
  expectedWords = new Set(words.map((row) => row.wordId)).size;
  oneWord = words[0]?.wordId ?? "";
  const writing = await prisma.characterHskLevel.findMany({
    where: { hskLevel: 1, character: { isHskHandwritingSubset: true } },
    select: { characterId: true },
  });
  expectedWriting = new Set(writing.map((row) => row.characterId)).size;
  // Progress "Write" counts HSK level 1 only (Epic 53 / Story 53-2). Of the 102 flagged characters,
  // 74 carry a level 1 row (72 + 茶 and 喝); the other 28 are level 2 only.
  if (expectedWriting !== 74)
    throw new Error(
      `Failed to seed the 74 HSK level 1 writing-list characters for Progress, found ${expectedWriting}`,
    );
  oneCharacter = writing[0]?.characterId ?? "";
  if (!oneWord || !oneCharacter)
    throw new Error("Failed to find seeded HSK 1 words and writing characters");
});

afterAll(async () => {
  await prisma.srsCardState.deleteMany({ where: { userId } });
  await prisma.activityEvent.deleteMany({ where: { userId } });
  await prisma.user.deleteMany({ where: { id: userId } });
  await disconnectDatabase();
});

describe("Progress summary on the real database (Epic 53 / Story 53-2)", () => {
  it("flags 茶 and 喝 on the writing list and no other new character (Epic 55 / Story 55-1)", async () => {
    const flagged = await prisma.character.findMany({
      where: { isHskHandwritingSubset: true, glyph: { in: ["茶", "喝"] } },
      select: { glyph: true },
    });
    expect(flagged.map((row) => row.glyph).sort()).toEqual(["喝", "茶"]);
    const total = await prisma.character.count({ where: { isHskHandwritingSubset: true } });
    expect(total).toBe(102);
  });

  it("a new account has the seed totals and zero counts, and no activity", async () => {
    const fresh = `${userId}-new`;
    await prisma.user.create({
      data: {
        id: fresh,
        email: `${fresh}@fixture.invalid`,
        passwordHash: "fixture-not-a-real-hash",
      },
    });
    try {
      const summary = await service.summary(fresh, OFFSET, NOW);
      expect(summary).toEqual({
        level: 1,
        words: { total: expectedWords, read: 0, hear: null, say: null },
        characters: { total: expectedWriting, write: 0 },
        week: { days: 0, reviews: 0 },
        hasActivity: false,
      });
    } finally {
      await prisma.user.deleteMany({ where: { id: fresh } });
    }
  });

  it("counts a correct recognition and a correct handwriting answer as read and write", async () => {
    await prisma.srsCardState.create({
      data: {
        userId,
        itemType: "word",
        itemId: oneWord,
        skillDimension: "digital_recognition",
        correctCount: 1,
        studyCount: 1,
      },
    });
    await prisma.srsCardState.create({
      data: {
        userId,
        itemType: "character",
        itemId: oneCharacter,
        skillDimension: "handwriting",
        correctCount: 1,
        studyCount: 1,
      },
    });

    const summary = await service.summary(userId, OFFSET, NOW);

    expect(summary.words).toEqual({ total: expectedWords, read: 1, hear: null, say: null });
    expect(summary.characters).toEqual({ total: expectedWriting, write: 1 });
  });

  it("a study action just before Monday 00:00 local is last week; just after is this week", async () => {
    await prisma.activityEvent.create({
      data: {
        userId,
        type: "review_rating",
        payload: {},
        createdAt: new Date(MONDAY_0000_LOCAL.getTime() - 1000),
      },
    });
    await prisma.activityEvent.create({
      data: { userId, type: "review_rating", payload: {}, createdAt: MONDAY_0000_LOCAL },
    });

    const summary = await service.summary(userId, OFFSET, NOW);

    // Only the one at Monday 00:00 local counts toward this week's reviews and days.
    expect(summary.week).toEqual({ days: 1, reviews: 1 });
    expect(summary.hasActivity).toBe(true);
  });

  it("reviews counts card ratings only; other study adds to days, not reviews", async () => {
    await prisma.activityEvent.create({
      data: {
        userId,
        type: "listening_practice_completed",
        payload: {},
        createdAt: new Date("2026-12-29T03:00:00.000Z"),
      },
    });
    await prisma.activityEvent.create({
      data: {
        userId,
        type: "review_rating",
        payload: {},
        createdAt: new Date("2026-12-30T04:00:00.000Z"),
      },
    });

    const summary = await service.summary(userId, OFFSET, NOW);

    // Local days this week: Monday (the rating at Mon 00:00), Tuesday (listening), Wednesday (rating): 3 days.
    expect(summary.week).toEqual({ days: 3, reviews: 2 });
  });
});
