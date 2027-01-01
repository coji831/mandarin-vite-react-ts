/**
 * @file apps/backend/tests/integration/quick-test-marks.test.ts
 * @description DB-backed proof for Epic 55 / Story 55-6 (quick test). Loads the authored question set from
 *   `content/seed/phase2/quick-test-questions.json` into the test database, then drives the real service and
 *   repository:
 *   - the seeded set has ten questions whose answer key is the word's own meaning;
 *   - a submit with the correct answer for two questions marks those two words, and the Progress "read" count
 *     (`ProgressSummaryRepository.countReadWords`) rises by two;
 *   - undo reverses that last submit: the Progress count goes back and the submit is flagged undone;
 *   - undo applies only to the last submit: after an undo with an earlier submit still standing, a second undo has
 *     nothing to reverse and the earlier marks survive;
 *   - a submit that leaves a question unanswered, or names an option that is not on its question, writes nothing;
 *   - undo takes back only the quick test's own effect: a rating made after the submit (through `ReviewService`)
 *     keeps its row, schedule and study history;
 *   - undo after a retake returns a word to its state from before the first quick test that marked it, unless the
 *     word was studied since.
 *
 *   The suite writes to the test branch only. `afterAll` removes the synthetic users (cascading their submits and marks),
 *   and removes the question and word rows it inserted itself. No `describe.skipIf`: an unreachable test database
 *   fails this file.
 */

import "reflect-metadata";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { prisma } from "../../src/shared/infrastructure/database/client.js";
import { QuickTestRepository } from "../../src/modules/quick-test/repositories/QuickTestRepository.js";
import { QuickTestService } from "../../src/modules/quick-test/services/QuickTestService.js";
import { QuickTestInputError } from "../../src/modules/quick-test/types/quick-test.js";
import { ProgressSummaryRepository } from "../../src/modules/progress/repositories/ProgressSummaryRepository.js";
import { ReviewRepository } from "../../src/modules/review/repositories/ReviewRepository.js";
import { ReviewService } from "../../src/modules/review/services/ReviewService.js";
import { SKILL_DIMENSIONS } from "@mandarin/shared-constants";
import { checkDatabase, disconnectDatabase } from "./helpers/db.js";

const db = await checkDatabase();
if (!db.available) {
  throw new Error(
    "Failed to reach the integration test database for the Story 55-6 quick test suite",
  );
}

const here = path.dirname(fileURLToPath(import.meta.url));
const SEED_FILE = path.resolve(here, "../../../../content/seed/phase2/quick-test-questions.json");
const WORDS_FILE = path.resolve(here, "../../../../content/seed/phase2/words.json");

interface SeedQuestion {
  id: string;
  position: number;
  wordId: string;
  options: { id: string; meaning: string }[];
  correctOptionId: string;
}

const seedQuestions = JSON.parse(fs.readFileSync(SEED_FILE, "utf8")) as SeedQuestion[];
const wordsFile = JSON.parse(fs.readFileSync(WORDS_FILE, "utf8")) as {
  id: string;
  simplified: string;
  pinyin: string;
  meaning: string;
  hskLevel: number;
}[];
const wordById = new Map(wordsFile.map((word) => [word.id, word]));

const userId = crypto.randomUUID();
const extraUserIds: string[] = [];
const createdWordIds: string[] = [];
const createdQuestionIds: string[] = [];

const repo = new QuickTestRepository();
const service = new QuickTestService(repo);
const progress = new ProgressSummaryRepository();
const reviewRepo = new ReviewRepository();
// The real rating writer; only the activity event is left out.
const reviews = new ReviewService(reviewRepo, { recordWithin: async () => undefined } as never);

const firstTwo = seedQuestions.slice(0, 2);
const correctAnswers = (questions: SeedQuestion[]) =>
  questions.map((q) => ({ questionId: q.id, optionId: q.correctOptionId }));

async function readCount(): Promise<number> {
  const wordIds = seedQuestions.map((q) => q.wordId);
  return progress.countReadWords(userId, wordIds);
}

async function dueWordIds(): Promise<string[]> {
  const rows = await reviewRepo.findDueItems(userId, "word", 100);
  return rows.map((row) => row.itemId);
}

beforeAll(async () => {
  await prisma.user.create({
    data: { id: userId, email: `quick-test-55-6-${userId}@example.test`, passwordHash: "not-used" },
  });
  // The first word already has a due recognition row, so its submit takes the update path and undo has a prior
  // review date to restore. The second word has no row, so its submit creates one and undo deletes it.
  await prisma.srsCardState.create({
    data: {
      userId,
      itemType: "word",
      itemId: firstTwo[0].wordId,
      skillDimension: SKILL_DIMENSIONS.DIGITAL_RECOGNITION,
      nextReview: new Date(Date.now() - 86_400_000),
    },
  });
  for (const question of seedQuestions) {
    const existing = await prisma.word.findUnique({
      where: { id: question.wordId },
      select: { id: true },
    });
    if (!existing) {
      const word = wordById.get(question.wordId);
      if (!word)
        throw new Error(`Failed to load quick test word ${question.wordId} from the content file`);
      await prisma.word.create({
        data: {
          id: word.id,
          simplified: word.simplified,
          pinyin: word.pinyin,
          meaning: word.meaning,
          hskLevel: word.hskLevel,
        },
      });
      createdWordIds.push(word.id);
    }
    const questionExists = await prisma.quickTestQuestion.findUnique({
      where: { id: question.id },
      select: { id: true },
    });
    if (!questionExists) {
      await prisma.quickTestQuestion.create({
        data: {
          id: question.id,
          position: question.position,
          wordId: question.wordId,
          options: question.options,
          correctOptionId: question.correctOptionId,
        },
      });
      createdQuestionIds.push(question.id);
    }
  }
});

afterAll(async () => {
  await prisma.user.deleteMany({ where: { id: { in: [userId, ...extraUserIds] } } });
  if (createdQuestionIds.length > 0) {
    await prisma.quickTestQuestion.deleteMany({ where: { id: { in: createdQuestionIds } } });
  }
  if (createdWordIds.length > 0) {
    await prisma.word.deleteMany({ where: { id: { in: createdWordIds } } });
  }
  await disconnectDatabase();
});

describe("quick test authored set and marks against the test database (Epic 55 / Story 55-6, DB)", () => {
  it("serves the ten authored questions in order without the answer key", async () => {
    const data = await service.listQuestions();
    expect(data.questions).toHaveLength(10);
    expect(data.questions.map((q) => q.position)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    for (const question of data.questions) {
      expect(question).not.toHaveProperty("correctOptionId");
      expect(question.chinese).not.toBe("");
    }
  });

  it("marks the words answered correctly and the Progress read count rises by that many", async () => {
    const before = await readCount();
    const answers = [
      ...correctAnswers(firstTwo),
      ...seedQuestions.slice(2).map((q) => ({
        questionId: q.id,
        optionId: q.options.find((o) => o.id !== q.correctOptionId)!.id,
      })),
    ];
    const result = await service.submit(userId, answers);

    expect(result.total).toBe(10);
    expect(new Set(result.markedWordIds)).toEqual(new Set(firstTwo.map((q) => q.wordId)));
    expect(await readCount()).toBe(before + 2);
  });

  it("keeps the marked words out of the review queue while they still count in Progress", async () => {
    const due = await dueWordIds();
    for (const question of firstTwo) {
      expect(due).not.toContain(question.wordId);
    }
    const row = await prisma.srsCardState.findFirst({
      where: {
        userId,
        itemType: "word",
        itemId: firstTwo[0].wordId,
        skillDimension: SKILL_DIMENSIONS.DIGITAL_RECOGNITION,
      },
    });
    expect(row?.correctCount).toBeGreaterThan(0);
    expect(row?.nextReview.getTime()).toBeGreaterThan(Date.now());
  });

  it("undo reverses the last submit's marks and the Progress count goes back", async () => {
    const before = await readCount();
    const result = await service.undoLast(userId);

    expect(new Set(result.unmarkedWordIds)).toEqual(new Set(firstTwo.map((q) => q.wordId)));
    expect(await readCount()).toBe(before - 2);
    const row = await prisma.quickTestSubmit.findUnique({ where: { id: result.submitId } });
    expect(row?.undoneAt).not.toBeNull();
  });

  it("undo puts a word that had a row back into the review queue on its prior date", async () => {
    const due = await dueWordIds();
    expect(due).toContain(firstTwo[0].wordId);
    expect(due).not.toContain(firstTwo[1].wordId);
    const row = await prisma.srsCardState.findFirst({
      where: {
        userId,
        itemType: "word",
        itemId: firstTwo[0].wordId,
        skillDimension: SKILL_DIMENSIONS.DIGITAL_RECOGNITION,
      },
    });
    expect(row?.nextReview.getTime()).toBeLessThanOrEqual(Date.now());
  });

  it("a second undo is refused once the last submit is undone, and the marks it reversed stay reversed", async () => {
    const wrongRest = seedQuestions.slice(1).map((q) => ({
      questionId: q.id,
      optionId: q.options.find((o) => o.id !== q.correctOptionId)!.id,
    }));
    const before = await readCount();
    await service.submit(userId, [...correctAnswers(seedQuestions.slice(0, 1)), ...wrongRest]);
    expect(await readCount()).toBe(before + 1);
    await service.undoLast(userId);
    expect(await readCount()).toBe(before);
    await expect(service.undoLast(userId)).rejects.toThrow(
      "Failed to undo quick test: no submit to undo",
    );
    expect(await readCount()).toBe(before);
  });

  it("writes nothing for a submit that leaves a question unanswered or names an unknown option", async () => {
    const before = await prisma.quickTestSubmit.count({ where: { userId } });
    const partial = correctAnswers(seedQuestions.slice(0, 9));
    await expect(service.submit(userId, partial)).rejects.toBeInstanceOf(QuickTestInputError);

    const badOption = correctAnswers(seedQuestions).map((a, i) =>
      i === 0 ? { ...a, optionId: "z" } : a,
    );
    await expect(service.submit(userId, badOption)).rejects.toBeInstanceOf(QuickTestInputError);

    expect(await prisma.quickTestSubmit.count({ where: { userId } })).toBe(before);
  });
});

const wordA = firstTwo[0].wordId;
const PRIOR_REVIEW = new Date("2026-01-01T00:00:00.000Z");

async function newLearner(): Promise<string> {
  const id = crypto.randomUUID();
  await prisma.user.create({
    data: { id, email: `quick-test-55-6-${id}@example.test`, passwordHash: "not-used" },
  });
  extraUserIds.push(id);
  return id;
}

/** Submits the whole set with only the first question right (`wordA`), or with every answer wrong. */
async function takeTest(learnerId: string, knows: boolean): Promise<void> {
  await service.submit(
    learnerId,
    seedQuestions.map((q, index) => ({
      questionId: q.id,
      optionId:
        knows && index === 0
          ? q.correctOptionId
          : q.options.find((o) => o.id !== q.correctOptionId)!.id,
    })),
  );
}

function recognitionRow(learnerId: string) {
  return prisma.srsCardState.findFirst({
    where: {
      userId: learnerId,
      itemType: "word",
      itemId: wordA,
      skillDimension: SKILL_DIMENSIONS.DIGITAL_RECOGNITION,
    },
  });
}

async function addDueRow(learnerId: string): Promise<void> {
  await prisma.srsCardState.create({
    data: {
      userId: learnerId,
      itemType: "word",
      itemId: wordA,
      skillDimension: SKILL_DIMENSIONS.DIGITAL_RECOGNITION,
      nextReview: PRIOR_REVIEW,
    },
  });
}

async function study(learnerId: string, rating: "again" | "good"): Promise<void> {
  await reviews.recordRating(learnerId, {
    itemType: "word",
    itemId: wordA,
    rating,
    skillDimension: SKILL_DIMENSIONS.DIGITAL_RECOGNITION,
  });
}

describe("quick test undo keeps progress earned after the test (Epic 55 / Story 55-6, DB)", () => {
  it("keeps the row, schedule and history of a word the test created and the learner then studied", async () => {
    const learner = await newLearner();
    await takeTest(learner, true);
    await study(learner, "good");
    const studied = await recognitionRow(learner);

    await service.undoLast(learner);

    const row = await recognitionRow(learner);
    expect(row).toMatchObject({
      nextReview: studied!.nextReview,
      lastReviewed: studied!.lastReviewed,
      studyCount: 1,
      correctCount: 1,
    });
  });

  it("keeps the later schedule of a word that had a row before the test", async () => {
    const learner = await newLearner();
    await addDueRow(learner);
    await takeTest(learner, true);
    await study(learner, "good");
    const studied = await recognitionRow(learner);

    await service.undoLast(learner);

    const row = await recognitionRow(learner);
    expect(row?.nextReview).toEqual(studied!.nextReview);
    expect(row?.correctCount).toBe(1);
  });

  it("takes the word out of the Progress count when the only study after the test was a miss", async () => {
    const learner = await newLearner();
    await takeTest(learner, true);
    await study(learner, "again");

    await service.undoLast(learner);

    const row = await recognitionRow(learner);
    expect(row).toMatchObject({ studyCount: 1, correctCount: 0 });
    expect(await progress.countReadWords(learner, [wordA])).toBe(0);
  });

  it("removes a word the test created after a retake and an undo", async () => {
    const learner = await newLearner();
    await takeTest(learner, true);
    await takeTest(learner, true);

    await service.undoLast(learner);

    expect(await recognitionRow(learner)).toBeNull();
  });

  it("restores the date from before the first test after a retake and an undo", async () => {
    const learner = await newLearner();
    await addDueRow(learner);
    await takeTest(learner, true);
    await takeTest(learner, true);
    expect((await recognitionRow(learner))?.correctCount).toBe(1);

    await service.undoLast(learner);

    const row = await recognitionRow(learner);
    expect(row?.nextReview).toEqual(PRIOR_REVIEW);
    expect(row?.correctCount).toBe(0);
  });

  it("reaches back past a retake that missed the word", async () => {
    const learner = await newLearner();
    await takeTest(learner, true);
    await takeTest(learner, false);
    await takeTest(learner, true);

    await service.undoLast(learner);

    expect(await recognitionRow(learner)).toBeNull();
  });

  it("returns to the studied schedule when the word was studied between the test and the retake", async () => {
    const learner = await newLearner();
    await takeTest(learner, true);
    await study(learner, "good");
    const studied = await recognitionRow(learner);
    await takeTest(learner, true);

    await service.undoLast(learner);

    const row = await recognitionRow(learner);
    expect(row).toMatchObject({
      nextReview: studied!.nextReview,
      studyCount: 1,
      correctCount: studied!.correctCount,
    });
  });
});
