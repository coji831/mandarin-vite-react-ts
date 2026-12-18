/**
 * @file apps/backend/src/modules/ai/__tests__/ai-flag-migration.test.ts
 * @description Schema + migration-shape test for Epic 34 / Story 34-2: the
 * hand-written `20261218000000_add_ai_feature_flag` migration creates the
 * additive `AiFeatureFlag` key/value table (key PK, Json value, updatedAt,
 * createdAt default), with a commented reversal.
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
  "prisma/migrations/20261218000000_add_ai_feature_flag/migration.sql",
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

describe("AiFeatureFlag schema + migration shape (Story 34-2)", () => {
  const body = modelBody("AiFeatureFlag");
  const strippedSql = stripSqlComments(migration);

  it("declares the AiFeatureFlag fields with key as @id", () => {
    expect(body).toMatch(/^\s*key\s+String\s+@id\s*$/m);
    expect(body).toMatch(/^\s*value\s+Json\s*$/m);
    expect(body).toMatch(/^\s*updatedAt\s+DateTime\s+@updatedAt\s*$/m);
    expect(body).toMatch(/^\s*createdAt\s+DateTime\s+@default\(now\(\)\)\s*$/m);
    expect(body).not.toContain("@relation");
  });

  it("is an additive-only CREATE TABLE with the key primary key", () => {
    expect(migration).toContain("ADDITIVE-ONLY");
    expect(strippedSql).toContain('CREATE TABLE "AiFeatureFlag"');
    expect(strippedSql).toContain('"key" TEXT NOT NULL');
    expect(strippedSql).toContain('"value" JSONB NOT NULL');
    expect(strippedSql).toContain('"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP');
    expect(strippedSql).toContain('PRIMARY KEY ("key")');

    const statements = strippedSql
      .split(";")
      .map((statement) => statement.trim())
      .filter(Boolean);
    expect(statements).toHaveLength(1);
    expect(statements[0]).toMatch(/^CREATE TABLE\b/);
    expect(strippedSql).not.toMatch(/\b(ALTER|DROP|DELETE|UPDATE|TRUNCATE|RENAME)\b/i);
  });

  it("carries a commented reversal for the new table", () => {
    expect(migration).toMatch(/--[^\n]*DROP TABLE "AiFeatureFlag"/);
  });
});
