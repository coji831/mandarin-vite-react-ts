/**
 * @file apps/backend/prisma/__tests__/speaking-word-record-migration.test.ts
 * @description Schema + migration-shape test for Epic 56 / Story 56-2: the hand-written
 *   `20270101120000_story_56_2_speaking_word_record` migration creates one table, additive-only.
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BACKEND_ROOT = path.resolve(__dirname, "../..");
const schema = fs.readFileSync(path.join(BACKEND_ROOT, "prisma/schema.prisma"), "utf-8");
const migration = fs.readFileSync(
  path.join(
    BACKEND_ROOT,
    "prisma/migrations/20270101120000_story_56_2_speaking_word_record/migration.sql",
  ),
  "utf-8",
);
const sql = migration
  .split(/\r?\n/)
  .map((line) => line.replace(/--.*$/, ""))
  .join("\n");

describe("SpeakingWordRecord schema and migration (Story 56-2)", () => {
  it("is keyed by learner and word, with both times optional", () => {
    const start = schema.indexOf("model SpeakingWordRecord {");
    const body = schema.slice(start, schema.indexOf("\n}", start));
    expect(body).toMatch(/heardAt\s+DateTime\?/);
    expect(body).toMatch(/saidAt\s+DateTime\?/);
    expect(body).toContain("@@id([userId, wordId])");
  });

  it("is additive-only and cascades from User and Word", () => {
    expect([...sql.matchAll(/CREATE TABLE "(\w+)"/g)].map((m) => m[1])).toEqual([
      "SpeakingWordRecord",
    ]);
    expect(sql).not.toMatch(/(?<!ON )\b(DROP|DELETE|UPDATE|TRUNCATE|RENAME|INSERT)\b/i);
    expect(sql).not.toMatch(/\bALTER TABLE "(?!SpeakingWordRecord")/);
    for (const [column, table] of [
      ["userId", "User"],
      ["wordId", "Word"],
    ]) {
      expect(sql).toContain(
        `FOREIGN KEY ("${column}") REFERENCES "${table}"("id") ON DELETE CASCADE`,
      );
    }
    expect(migration).toMatch(/--\s+DROP TABLE "SpeakingWordRecord";/);
  });
});
