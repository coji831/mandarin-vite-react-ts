/**
 * @file apps/backend/src/modules/preferences/__tests__/script-preference-schema.test.ts
 * @description Story 49-2: the `User.scriptPreference` column, its additive migration and the OpenAPI contract.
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
  .find((name) => name.endsWith("_add_user_script_preference")) as string;

describe("User.scriptPreference (Story 49-2)", () => {
  it("is a nullable column with no default", () => {
    const model = /model User \{[\s\S]*?\n\}/.exec(schema)?.[0] ?? "";
    expect(model).toMatch(/scriptPreference\s+String\?\s*$/m);
  });

  it("ships an additive migration that sorts after the carryover weight one", () => {
    expect(migrationName > "20261223160000_add_carryover_weight").toBe(true);
    const sql = fs
      .readFileSync(path.join(migrationDir, migrationName, "migration.sql"), "utf-8")
      .replace(/^--.*$/gm, "")
      .trim();
    expect(sql).toMatch(/^ALTER TABLE "User" ADD COLUMN\s+"scriptPreference" TEXT;$/);
  });
});

describe("OpenAPI preferencesScript (Story 49-2)", () => {
  const spec = yaml.load(
    fs.readFileSync(path.join(backendRoot, "src/shared/docs/openapi.yaml"), "utf-8"),
  ) as {
    paths: Record<
      string,
      Record<string, { security?: unknown; responses: Record<string, unknown> }>
    >;
    components: { schemas: Record<string, { required?: string[] }> };
  };

  it("documents an authenticated GET and PUT at the ROUTE_PATTERNS path", () => {
    expect(ROUTE_PATTERNS.preferencesScript).toBe("/v1/preferences/script");
    const item = spec.paths[ROUTE_PATTERNS.preferencesScript];
    expect(item?.get?.security).toBeDefined();
    expect(item?.put?.security).toBeDefined();
    expect(Object.keys(item?.get?.responses ?? {})).toEqual(["200", "401", "500"]);
    expect(Object.keys(item?.put?.responses ?? {})).toEqual(["200", "400", "401", "403", "500"]);
  });

  it("returns the { success, data } envelope", () => {
    expect(spec.components.schemas.ScriptPreferenceEnvelope?.required).toEqual(["success", "data"]);
    expect(spec.components.schemas.ScriptPreference?.required).toEqual(["script"]);
  });
});
