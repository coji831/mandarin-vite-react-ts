/**
 * @file apps/backend/src/modules/session-run/__tests__/session-run-schema.test.ts
 * @description Story 51-9: the `SessionRun` table, its additive migration, the route constant and the OpenAPI contract.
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
  .find((name) => name.endsWith("_add_session_run")) as string;

describe("SessionRun table (Story 51-9)", () => {
  it("is one row per user, keyed by a unique userId that cascades from User", () => {
    const model = /model SessionRun \{[\s\S]*?\n\}/.exec(schema)?.[0] ?? "";
    expect(model).toMatch(/userId\s+String\s+@unique/);
    expect(model).toMatch(/itemIndex\s+Int\s+@default\(0\)/);
    expect(model).toMatch(/step\s+String\n/);
    expect(model).toMatch(/updatedAt\s+DateTime\s+@updatedAt/);
    expect(model).toMatch(/onDelete: Cascade/);
    expect(schema).toMatch(/sessionRun\s+SessionRun\?/);
  });

  it("ships an additive migration that sorts after the focus preference one", () => {
    expect(migrationName > "20261227120000_add_user_focus_preference").toBe(true);
    const sql = fs
      .readFileSync(path.join(migrationDir, migrationName, "migration.sql"), "utf-8")
      .replace(/^--.*$/gm, "")
      .trim();
    expect(sql).toMatch(/^CREATE TABLE "SessionRun"/);
    expect(sql).toMatch(/CREATE UNIQUE INDEX "SessionRun_userId_key" ON "SessionRun"\("userId"\);/);
    expect(sql).toMatch(
      /ALTER TABLE "SessionRun" ADD CONSTRAINT "SessionRun_userId_fkey" FOREIGN KEY \("userId"\) REFERENCES "User"\("id"\) ON DELETE CASCADE/,
    );
    expect(sql).not.toMatch(/DROP /);
  });
});

describe("OpenAPI sessionRun (Story 51-9)", () => {
  const spec = yaml.load(
    fs.readFileSync(path.join(backendRoot, "src/shared/docs/openapi.yaml"), "utf-8"),
  ) as {
    paths: Record<
      string,
      Record<string, { security?: unknown; responses: Record<string, unknown> }>
    >;
    components: { schemas: Record<string, { required?: string[] }> };
  };

  it("documents an authenticated GET, PUT and DELETE at the ROUTE_PATTERNS path", () => {
    expect(ROUTE_PATTERNS.sessionRun).toBe("/v1/session/run");
    const item = spec.paths[ROUTE_PATTERNS.sessionRun];
    expect(item?.get?.security).toBeDefined();
    expect(item?.put?.security).toBeDefined();
    expect(item?.delete?.security).toBeDefined();
    expect(Object.keys(item?.get?.responses ?? {})).toEqual(["200", "401", "500"]);
    expect(Object.keys(item?.put?.responses ?? {})).toEqual(["200", "400", "401", "403", "500"]);
    expect(Object.keys(item?.delete?.responses ?? {})).toEqual(["200", "401", "403", "500"]);
  });

  it("returns the { success, data } envelope", () => {
    expect(spec.components.schemas.SessionRunEnvelope?.required).toEqual(["success", "data"]);
  });
});
