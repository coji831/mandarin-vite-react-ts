/**
 * @file apps/backend/src/modules/assistant/__tests__/nudge-preference-schema.test.ts
 * @description Story 46-1 AC1 and AC3: the `NudgePreference` Prisma model, its additive migration and the route's
 *   OpenAPI contract.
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
    fs.readdirSync(migrationDir).find((name) => name.endsWith("_add_nudge_preference")) as string,
    "migration.sql",
  ),
  "utf-8",
);

describe("NudgePreference Prisma model (Story 46-1)", () => {
  const model = /model NudgePreference \{[\s\S]*?\n\}/.exec(schema)?.[0] ?? "";

  it("declares userId as the id, optedIn defaulting to false, a nullable timeZone and updatedAt", () => {
    expect(model).toMatch(/userId\s+String\s+@id/);
    expect(model).toMatch(/optedIn\s+Boolean\s+@default\(false\)/);
    expect(model).toMatch(/timeZone\s+String\?/);
    expect(model).toMatch(/updatedAt\s+DateTime\s+@updatedAt/);
    expect(model).toContain("onDelete: Cascade");
    expect(schema).toMatch(/nudgePreference\s+NudgePreference\?/);
  });

  it("ships an additive migration: create table and cascade FK, no drops", () => {
    expect(migration).toContain('CREATE TABLE "NudgePreference"');
    expect(migration).toContain('"optedIn" BOOLEAN NOT NULL DEFAULT false');
    expect(migration).toContain("ON DELETE CASCADE");
    expect(migration).not.toMatch(/DROP |ALTER TABLE "(?!NudgePreference)/);
  });
});

describe("OpenAPI assistantNudgePreference (Story 46-1)", () => {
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
    expect(ROUTE_PATTERNS.assistantNudgePreference).toBe("/v1/assistant/nudge-preference");
    const item = spec.paths[ROUTE_PATTERNS.assistantNudgePreference];
    expect(item?.get?.security).toBeDefined();
    expect(item?.put?.security).toBeDefined();
    expect(Object.keys(item?.get?.responses ?? {})).toEqual(["200", "401", "500"]);
    expect(Object.keys(item?.put?.responses ?? {})).toEqual(["200", "400", "401", "500"]);
  });

  it("returns the { success, data } envelope", () => {
    expect(spec.components.schemas.NudgePreferenceEnvelope?.required).toEqual(["success", "data"]);
    expect(spec.components.schemas.NudgePreference?.required).toEqual(["optedIn", "timeZone"]);
    expect(spec.components.schemas.NudgePreferenceUpdate?.required).toEqual(["optedIn"]);
  });
});
