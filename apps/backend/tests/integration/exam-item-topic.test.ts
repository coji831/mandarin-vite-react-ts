/**
 * @file apps/backend/tests/integration/exam-item-topic.test.ts
 * @description Story 55-4 (exam item topic): `ExamItemRepository` reads `Word.topic` on the test database. A tagged
 *   row carries its topic; an untagged row carries `null` (shown as "Unsorted"). The additive migration only adds
 *   the nullable column. The suite writes two synthetic rows and removes them in `afterAll`.
 */

import "reflect-metadata";
import fs from "node:fs";
import path from "node:path";
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { prisma } from "../../src/shared/infrastructure/database/client.js";
import { ExamItemRepository } from "../../src/modules/exam-prep/repositories/ExamItemRepository.js";
import { checkDatabase, disconnectDatabase } from "./helpers/db.js";

const db = await checkDatabase();
if (!db.available) {
  throw new Error(
    "Failed to reach the integration test database for the Story 55-4 exam item topic suite",
  );
}

const TAGGED_ID = "w_test_55_4_tagged";
const UNTAGGED_ID = "w_test_55_4_untagged";
/** Level 1 is used so the row is read by the same query a level-1 mock reads. */
const LEVEL = 1;

const backendRoot = path.resolve(import.meta.dirname, "../..");
const migrationDir = path.join(backendRoot, "prisma/migrations");

beforeAll(async () => {
  await prisma.word.deleteMany({ where: { id: { in: [TAGGED_ID, UNTAGGED_ID] } } });
  await prisma.word.create({
    data: { id: TAGGED_ID, simplified: "时间", pinyin: "shíjiān", meaning: "time", topic: "time" },
  });
  await prisma.word.create({
    data: { id: UNTAGGED_ID, simplified: "茶", pinyin: "chá", meaning: "tea" },
  });
  await prisma.wordHskLevel.createMany({
    data: [
      { wordId: TAGGED_ID, hskLevel: LEVEL },
      { wordId: UNTAGGED_ID, hskLevel: LEVEL },
    ],
  });
});

afterAll(async () => {
  await prisma.wordHskLevel.deleteMany({ where: { wordId: { in: [TAGGED_ID, UNTAGGED_ID] } } });
  await prisma.word.deleteMany({ where: { id: { in: [TAGGED_ID, UNTAGGED_ID] } } });
  await disconnectDatabase();
});

describe("ExamItemRepository topic (Story 55-4)", () => {
  it("returns the topic of a tagged row and null for an untagged row", async () => {
    const rows = await new ExamItemRepository().findAuthoredWords(LEVEL);
    const tagged = rows.find((row) => row.id === TAGGED_ID);
    const untagged = rows.find((row) => row.id === UNTAGGED_ID);
    expect(tagged?.topic).toBe("time");
    expect(untagged?.topic).toBeNull();
  });

  it("ships an additive migration that only adds the nullable Word.topic column", () => {
    const dirName = fs
      .readdirSync(migrationDir)
      .find((name) => name.endsWith("_story_55_4_add_word_topic"));
    expect(dirName).toBeDefined();
    const sql = fs.readFileSync(
      path.join(migrationDir, dirName as string, "migration.sql"),
      "utf-8",
    );
    expect(sql).toMatch(/ALTER TABLE "Word" ADD COLUMN\s+"topic" TEXT;/);
    expect(sql).not.toMatch(/DROP |NOT NULL/);
  });
});
