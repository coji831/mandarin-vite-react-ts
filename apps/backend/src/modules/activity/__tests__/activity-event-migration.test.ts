/**
 * @file apps/backend/src/modules/activity/__tests__/activity-event-migration.test.ts
 * @description Schema + migration-shape test for Epic 32 / Story 32-2: the
 * hand-written `20261217130000_add_activity_event` migration creates the
 * monthly range-partitioned `ActivityEvent` table (composite PK including the
 * partition key, server-time anchor default, no FK to User), additive-only,
 * with a commented reversal.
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
  "prisma/migrations/20261217130000_add_activity_event/migration.sql",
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

describe("ActivityEvent schema + migration shape (Story 32-2)", () => {
  const body = modelBody("ActivityEvent");
  const strippedSql = stripSqlComments(migration);

  it("declares ActivityEvent fields with a composite PK and both indexes", () => {
    expect(body).toMatch(/^\s*id\s+String\s+@default\(uuid\(\)\)\s*$/m);
    expect(body).toMatch(/^\s*type\s+String\s*$/m);
    expect(body).toMatch(/^\s*userId\s+String\s*$/m);
    expect(body).toMatch(/^\s*payload\s+Json\s*$/m);
    expect(body).toMatch(/^\s*createdAt\s+DateTime\s+@default\(now\(\)\)\s*$/m);
    expect(body).toContain("@@id([id, createdAt])");
    expect(body).toContain("@@index([type, createdAt])");
    expect(body).toContain("@@index([userId, createdAt])");
  });

  it("has no @id on the id field and no relation/FK to User", () => {
    expect(body).not.toMatch(/\bid\s+String[^\n]*@id\b/);
    expect(body).not.toContain("@relation");
    expect(body).not.toMatch(/\bUser\b/);
  });

  it("is an additive-only CREATE TABLE partitioned by range on createdAt", () => {
    expect(migration).toContain("ADDITIVE-ONLY");
    expect(strippedSql).toContain('CREATE TABLE "ActivityEvent"');
    expect(strippedSql).toContain('PARTITION BY RANGE ("createdAt")');
    expect(strippedSql).toContain('PRIMARY KEY ("id", "createdAt")');
    expect(strippedSql).toContain("DEFAULT CURRENT_TIMESTAMP");

    const statements = strippedSql
      .split(";")
      .map((statement) => statement.trim())
      .filter(Boolean);
    expect(statements).toHaveLength(5);
    for (const statement of statements) {
      expect(statement).toMatch(/^CREATE (TABLE|INDEX)\b/);
    }
    expect(strippedSql).not.toMatch(/\b(ALTER|DROP|DELETE|UPDATE|TRUNCATE|RENAME)\b/i);
    expect(strippedSql).not.toMatch(/REFERENCES/i);
  });

  it("creates the monthly partitions with names aligned to their bounds", () => {
    expect(strippedSql).toContain(
      'CREATE TABLE "ActivityEvent_2026_12" PARTITION OF "ActivityEvent" ' +
        "FOR VALUES FROM ('2026-12-01 00:00:00') TO ('2027-01-01 00:00:00')",
    );
    expect(strippedSql).toContain(
      'CREATE TABLE "ActivityEvent_2027_01" PARTITION OF "ActivityEvent" ' +
        "FOR VALUES FROM ('2027-01-01 00:00:00') TO ('2027-02-01 00:00:00')",
    );
  });

  it("creates both btree indexes", () => {
    expect(strippedSql).toContain(
      'CREATE INDEX "ActivityEvent_type_createdAt_idx" ON "ActivityEvent"("type", "createdAt")',
    );
    expect(strippedSql).toContain(
      'CREATE INDEX "ActivityEvent_userId_createdAt_idx" ON "ActivityEvent"("userId", "createdAt")',
    );
  });

  it("carries a commented reversal for the new table", () => {
    expect(migration).toMatch(/--[^\n]*DROP TABLE "ActivityEvent"/);
  });
});
