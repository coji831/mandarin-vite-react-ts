/**
 * @file apps/backend/prisma/__tests__/speaking-guardrail-migration.test.ts
 * @description Schema + migration-shape test for Epic 37 / Story 37-1: the
 *   hand-written `20261219120000_add_speaking_guardrail` migration creates three
 *   new tables, additive-only, with a commented reversal, and the Prisma models
 *   carry the unique/index contracts the module (37-2) relies on.
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BACKEND_ROOT = path.resolve(__dirname, "../..");
const schema = fs.readFileSync(path.join(BACKEND_ROOT, "prisma/schema.prisma"), "utf-8");
const migration = fs.readFileSync(
  path.join(BACKEND_ROOT, "prisma/migrations/20261219120000_add_speaking_guardrail/migration.sql"),
  "utf-8",
);
const sql = migration
  .split(/\r?\n/)
  .map((line) => line.replace(/--.*$/, ""))
  .join("\n");

function modelBody(name: string): string {
  const start = schema.indexOf(`model ${name} {`);
  expect(start, `model ${name} not found`).toBeGreaterThanOrEqual(0);
  return schema.slice(start, schema.indexOf("\n}", start));
}

describe("speaking guardrail schema (Story 37-1)", () => {
  it("SpeakingLog is idempotent per user and indexed by week", () => {
    const body = modelBody("SpeakingLog");
    for (const field of [
      "sessionType String",
      "minutes     Int",
      "promptId    String?",
      "completedAt DateTime",
      "isoWeekKey  String",
      "clientLogId String",
    ]) {
      expect(body).toContain(field);
    }
    expect(body).toContain("@@unique([userId, clientLogId])");
    expect(body).toContain("@@index([userId, isoWeekKey])");
  });

  it("SpeakingTarget is one row per user", () => {
    const body = modelBody("SpeakingTarget");
    expect(body).toMatch(/userId\s+String\s+@unique/);
    expect(body).toMatch(/targetMinutes\s+Int/);
  });

  it("SpeakingNudge is unique per user, kind and week", () => {
    expect(modelBody("SpeakingNudge")).toContain("@@unique([userId, kind, isoWeekKey])");
  });

  it("User carries the three back-relations", () => {
    const body = modelBody("User");
    expect(body).toContain("SpeakingLog[]");
    expect(body).toContain("SpeakingTarget?");
    expect(body).toContain("SpeakingNudge[]");
  });
});

describe("speaking guardrail migration shape (Story 37-1)", () => {
  it("is additive-only: creates the three tables and touches nothing existing", () => {
    expect(migration).toContain("ADDITIVE-ONLY");
    expect([...sql.matchAll(/CREATE TABLE "(\w+)"/g)].map((m) => m[1]).sort()).toEqual([
      "SpeakingLog",
      "SpeakingNudge",
      "SpeakingTarget",
    ]);
    expect(sql).not.toMatch(/(?<!ON )\b(DROP|DELETE|UPDATE|TRUNCATE|RENAME|INSERT)\b/i);
    expect(sql).not.toMatch(/\bALTER TABLE "(?!Speaking)/);
    expect(sql).not.toMatch(/\bALTER COLUMN\b|\bDROP COLUMN\b/i);
  });

  it("creates the unique and index contracts", () => {
    expect(sql).toContain(
      'CREATE UNIQUE INDEX "SpeakingLog_userId_clientLogId_key" ON "SpeakingLog"("userId", "clientLogId")',
    );
    expect(sql).toContain(
      'CREATE INDEX "SpeakingLog_userId_isoWeekKey_idx" ON "SpeakingLog"("userId", "isoWeekKey")',
    );
    expect(sql).toContain(
      'CREATE UNIQUE INDEX "SpeakingTarget_userId_key" ON "SpeakingTarget"("userId")',
    );
    expect(sql).toContain(
      'CREATE UNIQUE INDEX "SpeakingNudge_userId_kind_isoWeekKey_key" ON "SpeakingNudge"("userId", "kind", "isoWeekKey")',
    );
  });

  it("cascades each table from User", () => {
    expect([
      ...sql.matchAll(/FOREIGN KEY \("userId"\) REFERENCES "User"\("id"\) ON DELETE CASCADE/g),
    ]).toHaveLength(3);
  });

  it("carries a commented reversal for every table", () => {
    for (const table of ["SpeakingNudge", "SpeakingTarget", "SpeakingLog"]) {
      expect(migration).toMatch(new RegExp(`--\\s+DROP TABLE "${table}";`));
    }
  });
});
