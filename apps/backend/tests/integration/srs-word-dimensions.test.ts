/**
 * @file apps/backend/tests/integration/srs-word-dimensions.test.ts
 * @description DB-backed proof for Epic 27 / Story 27-2: one word holds four
 * independent schedules, and rating one leaves the others untouched.
 *
 * WRITES ROWS, so it is opt-in: it runs only with `RUN_DB_WRITE_TESTS=1`.
 * Every row uses one synthetic userId and is deleted in `afterAll`, so it never
 * depends on or disturbs seed data. Point `TEST_DATABASE_URL` at a disposable
 * database before enabling it.
 */
import { describe, it, expect, afterAll } from "vitest";
import { prisma } from "../../src/shared/infrastructure/database/client.js";
import { ReviewRepository } from "../../src/modules/review/repositories/ReviewRepository.js";
import { checkDatabase, disconnectDatabase } from "./helpers/db.js";

const db = await checkDatabase();
const writesAllowed = process.env.RUN_DB_WRITE_TESTS === "1";
const USER = "integration-test-epic27-dimensions";
const WORD = "w_00001";

describe.skipIf(!db.available || !writesAllowed)(
  "one word, four schedules (Story 27-2, DB)",
  () => {
    const repository = new ReviewRepository();

    afterAll(async () => {
      await prisma.srsCardState.deleteMany({ where: { userId: USER } });
      await disconnectDatabase();
    });

    it("keeps recognition untouched when audio is rated", async () => {
      await prisma.srsCardState.deleteMany({ where: { userId: USER } });

      await repository.upsert(
        USER,
        "word",
        WORD,
        { studyCount: 4, correctCount: 3, intervalDays: 8, source: "due" },
        "digital_recognition",
      );
      const before = await repository.findByUserAndItem(USER, "word", WORD, "digital_recognition");

      await repository.upsert(
        USER,
        "word",
        WORD,
        { studyCount: 1, correctCount: 1, intervalDays: 2, source: "due" },
        "audio_spoken",
      );
      const after = await repository.findByUserAndItem(USER, "word", WORD, "digital_recognition");

      expect(before).not.toBeNull();
      expect(after?.studyCount).toBe(before?.studyCount);
      expect(after?.intervalDays).toBe(before?.intervalDays);
      expect(after?.nextReview).toEqual(before?.nextReview);
    });

    it("holds four rows for one word", async () => {
      for (const dimension of [
        "audio_spoken",
        "digital_recognition",
        "handwriting",
        "grammar_usage",
      ]) {
        await repository.upsert(USER, "word", WORD, { studyCount: 1 }, dimension);
      }

      const rows = await prisma.srsCardState.findMany({
        where: { userId: USER, itemType: "word", itemId: WORD },
      });

      expect(rows.map((row) => row.skillDimension).sort()).toEqual([
        "audio_spoken",
        "digital_recognition",
        "grammar_usage",
        "handwriting",
      ]);
    });

    it("rejects a second legacy (null) row for the same item", async () => {
      await prisma.srsCardState.deleteMany({ where: { userId: USER } });
      await repository.upsert(USER, "word", WORD, { studyCount: 1 }, null);

      await expect(
        prisma.srsCardState.create({
          data: { userId: USER, itemType: "word", itemId: WORD, skillDimension: null },
        }),
      ).rejects.toMatchObject({ code: "P2002" });
    });
  },
);
