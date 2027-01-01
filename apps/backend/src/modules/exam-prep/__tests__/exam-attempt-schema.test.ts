/**
 * @file apps/backend/src/modules/exam-prep/__tests__/exam-attempt-schema.test.ts
 * @description Story 46-5 AC1: the `ExamAttempt` Prisma model and its additive migration, plus the
 *   history route's OpenAPI contract.
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import yaml from "js-yaml";
import { ROUTE_PATTERNS } from "@mandarin/shared-constants";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const backendRoot = path.resolve(__dirname, "../../../..");
const schema = fs.readFileSync(path.join(backendRoot, "prisma/schema.prisma"), "utf-8");
const migrationDir = path.join(backendRoot, "prisma/migrations");
const migration = fs.readFileSync(
  path.join(
    migrationDir,
    fs.readdirSync(migrationDir).find((name) => name.endsWith("_add_exam_attempt")) as string,
    "migration.sql",
  ),
  "utf-8",
);

describe("ExamAttempt Prisma model (Story 46-5)", () => {
  const model = /model ExamAttempt \{[\s\S]*?\n\}/.exec(schema)?.[0] ?? "";

  it("declares the columns, the cascade FK and the history index", () => {
    for (const field of ["userId", "level", "part", "score", "total", "completedAt"]) {
      expect(model, field).toMatch(new RegExp(`\\n\\s+${field}\\s`));
    }
    expect(model).toContain("onDelete: Cascade");
    expect(model).toContain("@@index([userId, completedAt])");
    expect(schema).toMatch(/examAttempts\s+ExamAttempt\[\]/);
  });

  it("ships an additive migration: create table, index and cascade FK, no drops", () => {
    expect(migration).toContain('CREATE TABLE "ExamAttempt"');
    expect(migration).toContain('CREATE INDEX "ExamAttempt_userId_completedAt_idx"');
    expect(migration).toContain("ON DELETE CASCADE");
    expect(migration).not.toMatch(/DROP |ALTER TABLE "(?!ExamAttempt)/);
  });
});

describe("OpenAPI examPrepAttempts (Story 46-5)", () => {
  const spec = yaml.load(
    fs.readFileSync(path.join(backendRoot, "src/shared/docs/openapi.yaml"), "utf-8"),
  ) as {
    paths: Record<string, { get?: { security?: unknown; responses: Record<string, unknown> } }>;
    components: { schemas: Record<string, { required?: string[] }> };
  };

  it("documents an authenticated GET with 200, 401 and 500", () => {
    const operation = spec.paths[ROUTE_PATTERNS.examPrepAttempts]?.get;
    expect(operation).toBeDefined();
    expect(operation?.security).toBeDefined();
    expect(Object.keys(operation?.responses ?? {})).toEqual(["200", "400", "401", "500"]);
    expect(spec.components.schemas.ExamAttemptHistoryResponse?.required).toEqual([
      "success",
      "data",
      "sittings",
      "nextCursor",
    ]);
  });
});
