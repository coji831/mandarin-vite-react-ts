/**
 * @file apps/backend/src/modules/speech-scoring/__tests__/tone-gate-attempt-migration.test.ts
 * @description Schema + migration-shape test for Epic 31 / Story 31-3: the
 * hand-written `20261217120000_add_tone_gate_attempt` migration creates the
 * result-only `ToneGateAttempt` table keyed by a unique `idempotencyKey`
 * (never audio / F0), additive-only, with a commented reversal.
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
  "prisma/migrations/20261217120000_add_tone_gate_attempt/migration.sql",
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

describe("ToneGateAttempt schema + migration shape (Story 31-3)", () => {
  const body = modelBody("ToneGateAttempt");
  const strippedSql = stripSqlComments(migration);

  it("declares ToneGateAttempt with a unique idempotencyKey and the stored result columns", () => {
    expect(body).toMatch(/idempotencyKey\s+String\s+@unique/);
    for (const field of [
      "ownerKey",
      "isGuest",
      "mode",
      "drillId",
      "drillIndex",
      "totalDrills",
      "attemptNumber",
      "status",
      "verdict",
      "failingPairs",
      "nextStep",
      "quotaState",
      "createdAt",
    ]) {
      expect(body, `field ${field}`).toMatch(new RegExp(`^\\s*${field}\\s`, "m"));
    }
    expect(body).toContain("@@index([ownerKey, mode, createdAt])");
    expect(body).toContain("@@index([ownerKey, mode, attemptNumber])");
  });

  it("stores no audio or F0 columns in the schema or migration", () => {
    expect(body).not.toMatch(/^\s*audio\s/m);
    expect(body).not.toMatch(/^\s*f0\s/m);
    expect(strippedSql).not.toMatch(/"audio"/);
    expect(strippedSql).not.toMatch(/"f0"/);
  });

  it("is an additive-only CREATE TABLE with the unique key and both indexes", () => {
    expect(migration).toContain("ADDITIVE-ONLY");
    expect(strippedSql).toContain('CREATE TABLE "ToneGateAttempt"');
    expect(strippedSql).toContain(
      'CREATE UNIQUE INDEX "ToneGateAttempt_idempotencyKey_key" ON "ToneGateAttempt"("idempotencyKey")',
    );
    expect(strippedSql).toContain(
      'CREATE INDEX "ToneGateAttempt_ownerKey_mode_createdAt_idx" ON "ToneGateAttempt"("ownerKey", "mode", "createdAt")',
    );
    expect(strippedSql).toContain(
      'CREATE INDEX "ToneGateAttempt_ownerKey_mode_attemptNumber_idx" ON "ToneGateAttempt"("ownerKey", "mode", "attemptNumber")',
    );

    const statements = strippedSql
      .split(";")
      .map((statement) => statement.trim())
      .filter(Boolean);
    expect(statements).toHaveLength(4);
    for (const statement of statements) {
      expect(statement).toMatch(/^CREATE (TABLE|UNIQUE INDEX|INDEX)\b/);
    }
    expect(strippedSql).not.toMatch(/\b(ALTER|DROP|DELETE|UPDATE|TRUNCATE|RENAME)\b/i);
    expect(strippedSql).not.toMatch(/REFERENCES/i);
  });

  it("carries a commented reversal for the new table", () => {
    expect(migration).toMatch(/--[^\n]*DROP TABLE "ToneGateAttempt"/);
  });
});
