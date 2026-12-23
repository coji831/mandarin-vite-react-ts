/**
 * @file apps/backend/tests/integration/character-progress-projection.test.ts
 * @description DB-backed proof for Epic 27 / Story 27-4: rating a word's
 * recognition dimension projects `CharacterProgress`, the stored row equals a
 * fresh recomputation, other dimensions never touch it, and the character-count
 * gate now sees a non-zero count.
 *
 * WRITES ROWS -> opt-in with `RUN_DB_WRITE_TESTS=1`; one synthetic userId,
 * cleaned up in `afterAll`.
 */
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { prisma } from "../../src/shared/infrastructure/database/client.js";
import { ReviewRepository } from "../../src/modules/review/repositories/ReviewRepository.js";
import { ReviewService } from "../../src/modules/review/services/ReviewService.js";
import { recomputeCharacterProgress } from "../../src/modules/review/services/RecognitionProjection.js";
import { ProgressionService } from "../../src/modules/progression/services/ProgressionService.js";
import { ProgressionRepository } from "../../src/modules/progression/repositories/ProgressionRepository.js";
import { checkDatabase, disconnectDatabase } from "./helpers/db.js";

const db = await checkDatabase();
const writesAllowed = process.env.RUN_DB_WRITE_TESTS === "1";
const USER_EMAIL = "integration-test-epic27-projection@example.invalid";

async function clean(userId: string) {
  await prisma.srsCardState.deleteMany({ where: { userId } });
  await prisma.characterProgress.deleteMany({ where: { userId } });
}

describe.skipIf(!db.available || !writesAllowed)(
  "CharacterProgress projection (Story 27-4, DB)",
  () => {
    const review = new ReviewService(new ReviewRepository(), {
      recordWithin: async () => undefined,
    } as never);
    const progression = new ProgressionService(new ProgressionRepository());
    let USER = "";

    beforeAll(async () => {
      const user = await prisma.user.upsert({
        where: { email: USER_EMAIL },
        update: {},
        create: { email: USER_EMAIL, passwordHash: "not-a-real-hash" },
        select: { id: true },
      });
      USER = user.id;
    });

    afterAll(async () => {
      await clean(USER);
      await prisma.user.deleteMany({ where: { email: USER_EMAIL } });
      await disconnectDatabase();
    });

    it("projects one row per character, equal to a fresh recomputation", async () => {
      await clean(USER);

      const link = await prisma.wordCharacter.findFirst({ select: { wordId: true } });
      if (!link) throw new Error("seed data missing: no WordCharacter rows");

      const characters = await prisma.wordCharacter.findMany({
        where: { wordId: link.wordId },
        select: { characterId: true },
      });

      await review.recordRating(USER, {
        itemType: "word",
        itemId: link.wordId,
        rating: "good",
        skillDimension: "digital_recognition",
      });
      await review.recordRating(USER, {
        itemType: "word",
        itemId: link.wordId,
        rating: "again",
        skillDimension: "digital_recognition",
      });

      const stored = await prisma.characterProgress.findMany({ where: { userId: USER } });
      expect(stored).toHaveLength(characters.length);
      expect(stored.every((row) => row.confidence > 0)).toBe(true);

      const sourceRows = await prisma.srsCardState.findMany({
        where: {
          userId: USER,
          itemType: "word",
          skillDimension: "digital_recognition",
          itemId: link.wordId,
        },
        select: {
          studyCount: true,
          correctCount: true,
          lapses: true,
          nextReview: true,
          intervalDays: true,
        },
      });
      const recomputed = recomputeCharacterProgress(sourceRows);

      for (const row of stored) {
        expect({
          studyCount: row.studyCount,
          correctCount: row.correctCount,
          confidence: row.confidence,
          nextReview: row.nextReview,
          currentDelay: row.currentDelay,
          lapseCount: row.lapseCount,
        }).toEqual(recomputed);
      }
    });

    it("leaves the projection untouched for a non-recognition dimension", async () => {
      const before = await prisma.characterProgress.findMany({
        where: { userId: USER },
        orderBy: { characterId: "asc" },
      });
      const link = await prisma.wordCharacter.findFirst({ select: { wordId: true } });

      await review.recordRating(USER, {
        itemType: "word",
        itemId: link!.wordId,
        rating: "easy",
        skillDimension: "audio_spoken",
      });

      const after = await prisma.characterProgress.findMany({
        where: { userId: USER },
        orderBy: { characterId: "asc" },
      });

      expect(after).toEqual(before);
    });

    it("makes the character-count gate see a non-zero learned count", async () => {
      const gate = await progression.checkCharacterCountGate(USER);

      const learned = Number(/Characters learned: (\d+)/.exec(gate.details ?? "")?.[1] ?? "0");
      expect(learned).toBeGreaterThan(0);
    });
  },
);
