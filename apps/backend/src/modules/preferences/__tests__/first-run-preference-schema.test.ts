/**
 * @file apps/backend/src/modules/preferences/__tests__/first-run-preference-schema.test.ts
 * @description Epic 52 / Story 52-2: the two nullable `User` skip columns, their additive migration (read as SQL only),
 *   the route constant and the OpenAPI contract for `/v1/preferences/first-run`.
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
const migrationName = fs
  .readdirSync(migrationDir)
  .find((name) => name.endsWith("_add_user_first_run_skips")) as string;

describe("User first-run skip columns (Story 52-2)", () => {
  it("declares both as nullable columns with no default", () => {
    const model = /model User \{[\s\S]*?\n\}/.exec(schema)?.[0] ?? "";
    expect(model).toMatch(/startSkippedAt\s+DateTime\?\s*$/m);
    expect(model).toMatch(/toneCheckSkippedAt\s+DateTime\?\s*$/m);
  });

  it("ships an additive migration that sorts after the session run state one", () => {
    expect(migrationName > "20261228130000_add_session_run_state").toBe(true);
    const sql = fs
      .readFileSync(path.join(migrationDir, migrationName, "migration.sql"), "utf-8")
      .replace(/^--.*$/gm, "")
      .trim();
    expect(sql).toMatch(
      /^ALTER TABLE "User" ADD COLUMN\s+"startSkippedAt" TIMESTAMP\(3\),\s*ADD COLUMN\s+"toneCheckSkippedAt" TIMESTAMP\(3\);$/,
    );
    expect(sql).not.toMatch(/DROP|NOT NULL|DEFAULT/i);
  });
});

describe("OpenAPI preferencesFirstRun (Story 52-2)", () => {
  const spec = yaml.load(
    fs.readFileSync(path.join(backendRoot, "src/shared/docs/openapi.yaml"), "utf-8"),
  ) as {
    paths: Record<
      string,
      Record<string, { security?: unknown; responses: Record<string, unknown> }>
    >;
    components: { schemas: Record<string, { required?: string[]; enum?: string[] }> };
  };

  it("documents an authenticated GET and PUT at the ROUTE_PATTERNS path", () => {
    expect(ROUTE_PATTERNS.preferencesFirstRun).toBe("/v1/preferences/first-run");
    const item = spec.paths[ROUTE_PATTERNS.preferencesFirstRun];
    expect(item?.get?.security).toBeDefined();
    expect(item?.put?.security).toBeDefined();
    expect(Object.keys(item?.get?.responses ?? {})).toEqual(["200", "401", "500"]);
    expect(Object.keys(item?.put?.responses ?? {})).toEqual(["200", "400", "401", "403", "500"]);
  });

  it("returns the plain state and takes the step enum", () => {
    expect(spec.components.schemas.FirstRunState?.required).toEqual([
      "startSkipped",
      "toneCheckSkipped",
    ]);
    expect(spec.components.schemas.FirstRunStep?.enum).toEqual(["start", "toneCheck"]);
    expect(spec.components.schemas.FirstRunUpdate?.required).toEqual(["step", "skipped"]);
  });
});
