/**
 * @file apps/backend/src/modules/release-flags/__tests__/release-flag-schema.test.ts
 * @description Epic 48 / Story 48-4: the `FeatureFlag` Prisma model and its additive migration. The
 *   migration must be dated after 20261223130000, create only the new table, and leave the Epic 34
 *   `AiFeatureFlag` table untouched.
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const backendRoot = path.resolve(__dirname, "../../../..");
const schema = fs.readFileSync(path.join(backendRoot, "prisma/schema.prisma"), "utf-8");
const migrationDir = path.join(backendRoot, "prisma/migrations");
const MIGRATION_NAME = "20261223140000_add_feature_flag";
const migration = fs.readFileSync(
  path.join(migrationDir, MIGRATION_NAME, "migration.sql"),
  "utf-8",
);

describe("FeatureFlag Prisma model (Story 48-4)", () => {
  const model = /model FeatureFlag \{[\s\S]*?\n\}/.exec(schema)?.[0] ?? "";

  it("declares flag_key as the id, is_enabled defaulting to false, a cohort list and the admin id", () => {
    expect(model).toMatch(/flagKey\s+String\s+@id\s+@map\("flag_key"\)/);
    expect(model).toMatch(/isEnabled\s+Boolean\s+@default\(false\)\s+@map\("is_enabled"\)/);
    expect(model).toMatch(
      /rolloutCohort\s+String\[\]\s+@default\(\[\]\)\s+@map\("rollout_cohort"\)/,
    );
    expect(model).toMatch(/updatedByAdminId\s+String\?\s+@map\("updated_by_admin_id"\)/);
    expect(model).toMatch(/updatedAt\s+DateTime\s+@updatedAt/);
  });

  it("is separate from the AI-only AiFeatureFlag model", () => {
    expect(schema).toMatch(/model AiFeatureFlag \{/);
    expect(model).not.toMatch(/AiFeatureFlag/);
  });
});

describe("FeatureFlag migration (Story 48-4)", () => {
  it("is dated after the previous migration", () => {
    const names = fs
      .readdirSync(migrationDir)
      .filter((name) => /^\d{14}_/.test(name))
      .sort();
    const previous = names.filter((name) => name < MIGRATION_NAME).at(-1);
    expect(previous).toBe("20261223130000_add_user_encrypted_pii_profile");
  });

  it("creates the FeatureFlag table with the expected columns and defaults", () => {
    expect(migration).toContain('CREATE TABLE "FeatureFlag"');
    expect(migration).toContain('"flag_key" TEXT NOT NULL');
    expect(migration).toContain('"is_enabled" BOOLEAN NOT NULL DEFAULT false');
    expect(migration).toContain('"rollout_cohort" TEXT[] DEFAULT ARRAY[]::TEXT[]');
    expect(migration).toContain('"updated_by_admin_id" TEXT');
    expect(migration).toContain('CONSTRAINT "FeatureFlag_pkey" PRIMARY KEY ("flag_key")');
  });

  it("is additive: no drops, no alteration of existing tables", () => {
    const statements = migration
      .split("\n")
      .filter((line) => !line.trimStart().startsWith("--"))
      .join("\n");
    expect(statements).not.toMatch(/DROP /);
    expect(statements).not.toMatch(/ALTER TABLE/);
    expect(statements).not.toContain("AiFeatureFlag");
  });
});
