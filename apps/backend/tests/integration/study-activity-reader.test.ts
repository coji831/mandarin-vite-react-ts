/**
 * @file apps/backend/tests/integration/study-activity-reader.test.ts
 * @description DB-backed proof for Epic 53 / Story 53-1: the study-activity reader answers "what did this learner study
 *   in [from, to)" and "when did they last study" from the real ActivityEvent, ExamAttempt and ReadingSession rows.
 *   Rows are written directly with Prisma, under fixture users, and removed afterwards.
 */
import crypto from "node:crypto";
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { prisma } from "../../src/shared/infrastructure/database/client.js";
import { checkDatabase, disconnectDatabase } from "./helpers/db.js";
import { StudyActivityReader } from "../../src/modules/progress/services/StudyActivityReader.js";
import { ActivityStudyReads } from "../../src/modules/activity/services/ActivityStudyReads.js";
import { ExamAttemptTimeReader } from "../../src/modules/exam-prep/repositories/ExamAttemptRepository.js";
import { ReadingSessionTimeReader } from "../../src/modules/readers/repositories/ReadingSessionTimeReader.js";

const db = await checkDatabase();
if (!db.available) {
  throw new Error(
    "Failed to reach the integration test database for the Story 53-1 study reader suite",
  );
}

const runId = crypto.randomUUID();
const learner = `study-reader-${runId}`;
const other = `study-reader-other-${runId}`;
const T = (iso: string) => new Date(iso);
const FROM = T("2026-12-21T00:00:00.000Z");
const TO = T("2026-12-28T00:00:00.000Z");
const reader = new StudyActivityReader({
  events: new ActivityStudyReads(),
  exams: new ExamAttemptTimeReader(),
  readings: new ReadingSessionTimeReader(),
});
let passageId = "";

beforeAll(async () => {
  for (const id of [learner, other]) {
    await prisma.user.create({
      data: { id, email: `${id}@fixture.invalid`, passwordHash: "fixture-not-a-real-hash" },
    });
  }
  const passage = await prisma.passage.findFirst({ select: { id: true } });
  if (!passage) throw new Error("Failed to find a seeded passage for the study reader suite");
  passageId = passage.id;
});

afterAll(async () => {
  for (const id of [learner, other]) {
    await prisma.activityEvent.deleteMany({ where: { userId: id } });
    await prisma.examAttempt.deleteMany({ where: { userId: id } });
    await prisma.readingSession.deleteMany({ where: { userId: id } });
    await prisma.user.deleteMany({ where: { id } });
  }
  await disconnectDatabase();
});

async function event(userId: string, type: string, createdAt: Date) {
  await prisma.activityEvent.create({ data: { userId, type, payload: {}, createdAt } });
}

describe("StudyActivityReader.between (Epic 53 / Story 53-1)", () => {
  it("counts each study source and returns the times oldest first", async () => {
    await event(learner, "review_rating", T("2026-12-22T09:00:00.000Z"));
    await event(learner, "listening_practice_completed", T("2026-12-23T09:00:00.000Z"));
    await event(learner, "quiz_completed", T("2026-12-24T09:00:00.000Z"));
    await prisma.examAttempt.create({
      data: {
        userId: learner,
        level: 1,
        part: "listening",
        score: 32,
        total: 40,
        completedAt: T("2026-12-25T09:00:00.000Z"),
      },
    });
    await prisma.readingSession.create({
      data: { userId: learner, passageId, lastAccessedAt: T("2026-12-26T09:00:00.000Z") },
    });

    const times = await reader.between(learner, FROM, TO);

    expect(times.map((at) => at.toISOString())).toEqual([
      "2026-12-22T09:00:00.000Z",
      "2026-12-23T09:00:00.000Z",
      "2026-12-24T09:00:00.000Z",
      "2026-12-25T09:00:00.000Z",
      "2026-12-26T09:00:00.000Z",
    ]);
  });

  it("includes a time at the window start and excludes one at the end", async () => {
    const start = "2026-12-29T00:00:00.000Z";
    await event(other, "review_rating", T(start));
    await event(other, "review_rating", T("2026-12-30T00:00:00.000Z"));

    const times = await reader.between(other, T(start), T("2026-12-30T00:00:00.000Z"));

    expect(times.map((at) => at.toISOString())).toEqual([start]);
  });

  it("ignores events that are not study activity", async () => {
    const isolated = `study-reader-iso-${runId}`;
    await prisma.user.create({
      data: {
        id: isolated,
        email: `${isolated}@fixture.invalid`,
        passwordHash: "fixture-not-a-real-hash",
      },
    });
    try {
      await event(isolated, "account_registered", T("2026-12-22T09:00:00.000Z"));
      await event(isolated, "gate_passed", T("2026-12-22T10:00:00.000Z"));

      expect(await reader.between(isolated, FROM, TO)).toEqual([]);
      expect(await reader.latest(isolated)).toBeNull();
    } finally {
      await prisma.activityEvent.deleteMany({ where: { userId: isolated } });
      await prisma.user.deleteMany({ where: { id: isolated } });
    }
  });

  it("never returns another learner's study", async () => {
    const times = await reader.between(learner, FROM, TO);
    expect(times.every((at) => at >= FROM && at < TO)).toBe(true);
    expect(times.map((at) => at.toISOString())).not.toContain("2026-12-29T00:00:00.000Z");
  });
});

describe("StudyActivityReader.latest (Epic 53 / Story 53-1)", () => {
  it("returns the latest study time across every source", async () => {
    expect((await reader.latest(learner))?.toISOString()).toBe("2026-12-26T09:00:00.000Z");
  });

  it("uses a reading session's completedAt when it is the latest time", async () => {
    const solo = `study-reader-read-${runId}`;
    await prisma.user.create({
      data: { id: solo, email: `${solo}@fixture.invalid`, passwordHash: "fixture-not-a-real-hash" },
    });
    try {
      await prisma.readingSession.create({
        data: {
          userId: solo,
          passageId,
          lastAccessedAt: T("2026-12-20T09:00:00.000Z"),
          completedAt: T("2026-12-27T09:00:00.000Z"),
        },
      });

      expect((await reader.latest(solo))?.toISOString()).toBe("2026-12-27T09:00:00.000Z");
      const between = await reader.between(solo, T("2026-12-27T00:00:00.000Z"), TO);
      expect(between.map((at) => at.toISOString())).toEqual(["2026-12-27T09:00:00.000Z"]);
    } finally {
      await prisma.readingSession.deleteMany({ where: { userId: solo } });
      await prisma.user.deleteMany({ where: { id: solo } });
    }
  });

  it("is null for a learner with no study", async () => {
    const empty = `study-reader-empty-${runId}`;
    await prisma.user.create({
      data: {
        id: empty,
        email: `${empty}@fixture.invalid`,
        passwordHash: "fixture-not-a-real-hash",
      },
    });
    try {
      expect(await reader.latest(empty)).toBeNull();
      expect(await reader.between(empty, FROM, TO)).toEqual([]);
    } finally {
      await prisma.user.deleteMany({ where: { id: empty } });
    }
  });
});
