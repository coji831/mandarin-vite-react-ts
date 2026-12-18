/**
 * @file apps/backend/src/modules/ai/__tests__/ai-call-log-migration.test.ts
 * @description Schema + migration-shape test for Epic 34 / Story 34-3: the
 * hand-written `20261218010000_add_ai_call_log` migration creates the monthly
 * range-partitioned `AICallLog` table (composite PK including the partition
 * key, server-time anchor default, no FK to User, no raw audio column),
 * additive-only, with three indexes and a commented reversal.
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BACKEND_ROOT = path.resolve(__dirname, "../../../..");
const SCHEMA_PATH = path.join(BACKEND_ROOT, "prisma/schema.prisma");
const MIGRATION_PATH = path.join(
  BACKEND_ROOT,
  "prisma/migrations/20261218010000_add_ai_call_log/migration.sql",
);

const schema = fs.readFileSync(SCHEMA_PATH, "utf-8");
const migration = fs.readFileSync(MIGRATION_PATH, "utf-8");

function modelBody(modelName: string): string {
  const start = schema.indexOf(`model ${modelName} {`);
  expect(start, `model ${modelName} not found`).toBeGreaterThanOrEqual(0);
  const end = schema.indexOf("\n}", start);
  return schema.slice(start + `model ${modelName} {`.length, end);
}

function stripSqlComments(sql: string): string {
  return sql
    .split(/\r?\n/)
    .map((line) => line.replace(/--.*$/, ""))
    .join("\n");
}

describe("AICallLog schema + migration shape (Story 34-3)", () => {
  const body = modelBody("AICallLog");
  const strippedSql = stripSqlComments(migration);

  it("declares the AICallLog column set with a composite PK and three indexes", () => {
    expect(body).toMatch(/^\s*id\s+String\s+@default\(uuid\(\)\)\s*$/m);
    expect(body).toMatch(/^\s*createdAt\s+DateTime\s+@default\(now\(\)\)\s*$/m);
    expect(body).toMatch(/^\s*userId\s+String\?\s*$/m);
    expect(body).toMatch(/^\s*guestKey\s+String\?\s*$/m);
    expect(body).toMatch(/^\s*surface\s+String\s*$/m);
    expect(body).toMatch(/^\s*task\s+String\s*$/m);
    expect(body).toMatch(/^\s*provider\s+String\s*$/m);
    expect(body).toMatch(/^\s*model\s+String\?\s*$/m);
    expect(body).toMatch(/^\s*promptId\s+String\s*$/m);
    expect(body).toMatch(/^\s*promptVersion\s+String\s*$/m);
    expect(body).toMatch(/^\s*inputTokens\s+Int\s+@default\(0\)\s*$/m);
    expect(body).toMatch(/^\s*outputTokens\s+Int\s+@default\(0\)\s*$/m);
    expect(body).toMatch(/^\s*latencyMs\s+Int\s*$/m);
    expect(body).toMatch(/^\s*schemaValid\s+Boolean\s+@default\(false\)\s*$/m);
    expect(body).toMatch(/^\s*fallback\s+Boolean\s+@default\(false\)\s*$/m);
    expect(body).toMatch(/^\s*ok\s+Boolean\s+@default\(true\)\s*$/m);
    expect(body).toMatch(/^\s*errorCode\s+String\?\s*$/m);
    expect(body).toMatch(/^\s*costMicros\s+Int\s+@default\(0\)\s*$/m);
    expect(body).toMatch(/^\s*attempts\s+Int\s+@default\(1\)\s*$/m);
    expect(body).toMatch(/^\s*promptText\s+String\?\s*$/m);
    expect(body).toMatch(/^\s*responseText\s+String\?\s*$/m);
    expect(body).toMatch(/^\s*payloadScrubbed\s+Boolean\s+@default\(false\)\s*$/m);
    expect(body).toMatch(/^\s*outcome\s+String\?\s*$/m);
    expect(body).toMatch(/^\s*outcomeAt\s+DateTime\?\s*$/m);
    expect(body).toMatch(/^\s*retrievalHit\s+Boolean\?\s*$/m);
    expect(body).toMatch(/^\s*lowConfidence\s+Boolean\?\s*$/m);
    expect(body).toMatch(/^\s*redirect\s+Boolean\?\s*$/m);
    expect(body).toMatch(/^\s*goldenSetId\s+String\?\s*$/m);
    expect(body).toMatch(/^\s*requestId\s+String\?\s*$/m);

    expect(body).toContain("@@id([id, createdAt])");
    expect(body).toContain("@@index([surface, createdAt])");
    expect(body).toContain("@@index([userId, createdAt])");
    expect(body).toContain("@@index([guestKey, createdAt])");
  });

  it("has no @id on id, no @@map, no relation/FK, and no raw audio column", () => {
    expect(body).not.toMatch(/\bid\s+String[^\n]*@id\b/);
    expect(body).not.toContain("@@map");
    expect(body).not.toContain("@relation");
    expect(body).not.toMatch(/\bUser\b/);
    expect(body).not.toMatch(/\baudio/i);
  });

  it("is an additive-only CREATE TABLE partitioned by range on createdAt", () => {
    expect(migration).toContain("ADDITIVE-ONLY");
    expect(strippedSql).toContain('CREATE TABLE "AICallLog"');
    expect(strippedSql).toContain('PARTITION BY RANGE ("createdAt")');
    expect(strippedSql).toContain('PRIMARY KEY ("id", "createdAt")');
    expect(strippedSql).toContain('"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP');
    expect(strippedSql).toContain('"payloadScrubbed" BOOLEAN NOT NULL DEFAULT false');
    expect(strippedSql).toContain('"attempts" INTEGER NOT NULL DEFAULT 1');

    const statements = strippedSql
      .split(";")
      .map((statement) => statement.trim())
      .filter(Boolean);
    expect(statements).toHaveLength(6);
    for (const statement of statements) {
      expect(statement).toMatch(/^CREATE (TABLE|INDEX)\b/);
    }
    expect(strippedSql).not.toMatch(/\b(ALTER|DROP|DELETE|UPDATE|TRUNCATE|RENAME)\b/i);
    expect(strippedSql).not.toMatch(/REFERENCES/i);
  });

  it("creates the monthly partitions with names aligned to their bounds", () => {
    expect(strippedSql).toContain(
      'CREATE TABLE "AICallLog_2026_12" PARTITION OF "AICallLog" ' +
        "FOR VALUES FROM ('2026-12-01 00:00:00') TO ('2027-01-01 00:00:00')",
    );
    expect(strippedSql).toContain(
      'CREATE TABLE "AICallLog_2027_01" PARTITION OF "AICallLog" ' +
        "FOR VALUES FROM ('2027-01-01 00:00:00') TO ('2027-02-01 00:00:00')",
    );
  });

  it("creates all three btree indexes", () => {
    expect(strippedSql).toContain(
      'CREATE INDEX "AICallLog_surface_createdAt_idx" ON "AICallLog"("surface", "createdAt")',
    );
    expect(strippedSql).toContain(
      'CREATE INDEX "AICallLog_userId_createdAt_idx" ON "AICallLog"("userId", "createdAt")',
    );
    expect(strippedSql).toContain(
      'CREATE INDEX "AICallLog_guestKey_createdAt_idx" ON "AICallLog"("guestKey", "createdAt")',
    );
  });

  it("carries a commented reversal for the new table", () => {
    expect(migration).toMatch(/--[^\n]*DROP TABLE "AICallLog"/);
  });
});
