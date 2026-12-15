/**
 * @file apps/backend/src/modules/goal-router/__tests__/goal-router-fields-migration.test.ts
 * @description Schema + migration-shape test for Epic 30 / Story 30-2: the
 *   hand-written `20261215120000_add_goal_router_fields` migration adds five
 *   nullable columns to `PhaseGate` (Q4 option A1), additive-only, with a
 *   commented reversal — and leaves `track` / existing rows untouched.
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
  "prisma/migrations/20261215120000_add_goal_router_fields/migration.sql",
);

const schema = fs.readFileSync(SCHEMA_PATH, "utf-8");
const migration = fs.readFileSync(MIGRATION_PATH, "utf-8");

interface ExpectedColumn {
  name: string;
  prismaType: string;
  sqlType: string;
}

const EXPECTED_COLUMNS: ExpectedColumn[] = [
  { name: "weeklyStudyHours", prismaType: "Int?", sqlType: "INTEGER" },
  { name: "syllabusPreference", prismaType: "String?", sqlType: "TEXT" },
  { name: "goalObjective", prismaType: "String?", sqlType: "TEXT" },
  { name: "goalHorizon", prismaType: "String?", sqlType: "TEXT" },
  { name: "handwritingTolerance", prismaType: "String?", sqlType: "TEXT" },
];

interface PrismaField {
  type: string;
  attributes: string;
}

function prismaModelFields(modelName: string): Map<string, PrismaField> {
  const start = schema.indexOf(`model ${modelName} {`);
  expect(start, `model ${modelName} not found`).toBeGreaterThanOrEqual(0);
  const end = schema.indexOf("\n}", start);
  const body = schema
    .slice(start + `model ${modelName} {`.length, end)
    .split(/\r?\n/)
    .map((line) => line.replace(/\/\/.*$/, "").trim())
    .filter((line) => line.length > 0 && !line.startsWith("@"));

  const fields = new Map<string, PrismaField>();
  for (const line of body) {
    const match = /^(\w+)\s+([\w?[\]]+)(?:\s+(.*))?$/.exec(line);
    expect(match, `unparseable Prisma field line: "${line}"`).not.toBeNull();
    if (!match) continue;
    fields.set(match[1], { type: match[2], attributes: match[3] ?? "" });
  }
  return fields;
}

/** Strip SQL line comments so the commented reversal is not read as DDL. */
function stripSqlComments(sql: string): string {
  return sql
    .split(/\r?\n/)
    .map((line) => line.replace(/--.*$/, ""))
    .join("\n");
}

interface AddColumnClause {
  name: string;
  sqlType: string;
  notNull: boolean;
  defaultValue: string | null;
}

function migrationAddColumns(sql: string): Map<string, AddColumnClause> {
  const stripped = stripSqlComments(sql);
  const clauses = new Map<string, AddColumnClause>();
  const pattern = /ADD COLUMN\s+"(\w+)"\s+([A-Z]+)([^,\n;]*)/g;
  for (const match of stripped.matchAll(pattern)) {
    const rest = match[3];
    const defaultMatch = /DEFAULT\s+(\S+)/.exec(rest);
    clauses.set(match[1], {
      name: match[1],
      sqlType: match[2],
      notNull: /\bNOT NULL\b/.test(rest),
      defaultValue: defaultMatch ? defaultMatch[1] : null,
    });
  }
  return clauses;
}

describe("PhaseGate goal-router fields schema + migration shape (Story 30-2)", () => {
  const phaseGateFields = prismaModelFields("PhaseGate");
  const addColumns = migrationAddColumns(migration);
  const strippedSql = stripSqlComments(migration);

  it("declares exactly the five goal-router columns in both Prisma and SQL", () => {
    const expectedNames = EXPECTED_COLUMNS.map((column) => column.name).sort();
    for (const column of EXPECTED_COLUMNS) {
      expect(phaseGateFields.has(column.name), `Prisma field ${column.name}`).toBe(true);
    }
    expect([...addColumns.keys()].sort()).toEqual(expectedNames);
  });

  it("matches every new Prisma field to its nullable SQL column type and has no default", () => {
    for (const expected of EXPECTED_COLUMNS) {
      const prismaField = phaseGateFields.get(expected.name);
      const sqlColumn = addColumns.get(expected.name);
      expect(prismaField, `Prisma field ${expected.name}`).toBeDefined();
      expect(sqlColumn, `SQL column ${expected.name}`).toBeDefined();
      if (!prismaField || !sqlColumn) continue;

      expect(prismaField.type, `Prisma type ${expected.name}`).toBe(expected.prismaType);
      expect(prismaField.attributes, `no Prisma @default on ${expected.name}`).not.toContain(
        "@default",
      );
      expect(sqlColumn.sqlType, `SQL type ${expected.name}`).toBe(expected.sqlType);
      expect(sqlColumn.notNull, `nullable ${expected.name}`).toBe(false);
      expect(sqlColumn.defaultValue, `no DEFAULT on ${expected.name}`).toBeNull();
    }
  });

  it("touches no existing column: track is unchanged and absent from the migration", () => {
    expect(phaseGateFields.get("track")?.type).toBe("String?");
    expect(phaseGateFields.get("toneGatePassed")?.type).toBe("Boolean");
    expect(phaseGateFields.get("toneGatePassed")?.attributes).toContain("@default(false)");
    expect(strippedSql).not.toContain('"track"');
    expect(strippedSql).not.toContain('"toneGatePassed"');
  });

  it("is additive-only ALTER TABLE ... ADD COLUMN with a commented reversal", () => {
    expect(migration).toContain("ADDITIVE-ONLY");
    expect(migration).toContain('ALTER TABLE "PhaseGate"');
    const statements = strippedSql
      .split(";")
      .map((statement) => statement.trim())
      .filter(Boolean);
    expect(statements).toHaveLength(1);
    expect(statements[0]).toMatch(/^ALTER TABLE "PhaseGate"\s+ADD COLUMN/);
    expect(strippedSql).not.toMatch(/\b(DROP|DELETE|UPDATE|TRUNCATE|RENAME|CREATE)\b/i);
    expect(strippedSql).not.toMatch(/\bALTER COLUMN\b/i);

    for (const column of EXPECTED_COLUMNS) {
      const reversalPattern = new RegExp(`--[^\\n]*DROP COLUMN "${column.name}"`);
      expect(migration, `commented reversal for ${column.name}`).toMatch(reversalPattern);
    }
  });

  it("adds no new model, no track column on User and does not revive LearnerProfile", () => {
    expect(schema).not.toMatch(/model\s+LearnerProfile\b/);
    expect(schema).not.toMatch(/model\s+LearnerGoal\b/);
    const userFields = prismaModelFields("User");
    expect(userFields.has("track")).toBe(false);
    expect(userFields.has("weeklyStudyHours")).toBe(false);
  });
});
