/**
 * @file apps/backend/src/modules/tone-gate/__tests__/tone-gate-drill-migration.test.ts
 * @description Schema + migration-shape test for Epic 29 / Story 29.1:
 *   the hand-written `20261214121000_add_tone_gate_drill` migration creates the
 *   `ToneGateDrill` table with exactly the columns and SQL types declared by
 *   the Prisma `ToneGateDrill` model, additive-only, with no scoring fields.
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
  "prisma/migrations/20261214121000_add_tone_gate_drill/migration.sql",
);

const schema = fs.readFileSync(SCHEMA_PATH, "utf-8");
const migration = fs.readFileSync(MIGRATION_PATH, "utf-8");

interface ExpectedColumn {
  name: string;
  /** Prisma scalar type as written in schema.prisma (including `?`). */
  prismaType: string;
  /** Exact SQL type token in the migration column definition. */
  sqlType: string;
  notNull: boolean;
  defaultValue?: string;
}

const EXPECTED_COLUMNS: ExpectedColumn[] = [
  { name: "id", prismaType: "String", sqlType: "TEXT", notNull: true },
  { name: "chinese", prismaType: "String", sqlType: "TEXT", notNull: true },
  { name: "firstPinyin", prismaType: "String", sqlType: "TEXT", notNull: true },
  { name: "secondPinyin", prismaType: "String", sqlType: "TEXT", notNull: true },
  { name: "firstTone", prismaType: "Int", sqlType: "INTEGER", notNull: true },
  { name: "secondTone", prismaType: "Int", sqlType: "INTEGER", notNull: true },
  { name: "tonePattern", prismaType: "String", sqlType: "TEXT", notNull: true },
  { name: "audioRef", prismaType: "String", sqlType: "TEXT", notNull: true },
  { name: "content_hash", prismaType: "String?", sqlType: "CHAR(64)", notNull: false },
  {
    name: "createdAt",
    prismaType: "DateTime",
    sqlType: "TIMESTAMP(3)",
    notNull: true,
    defaultValue: "CURRENT_TIMESTAMP",
  },
  { name: "updatedAt", prismaType: "DateTime", sqlType: "TIMESTAMP(3)", notNull: true },
];

interface PrismaField {
  type: string;
  attributes: string;
}

function prismaModelFields(modelName: string): Map<string, PrismaField> {
  const start = schema.indexOf(`model ${modelName} {`);
  expect(start).toBeGreaterThanOrEqual(0);
  const end = schema.indexOf("\n}", start);
  const body = schema
    .slice(start + `model ${modelName} {`.length, end)
    .split(/\r?\n/)
    .map((line) => line.replace(/\/\/.*$/, "").trim())
    .filter(Boolean);

  const fields = new Map<string, PrismaField>();
  for (const line of body) {
    const match = /^(\w+)\s+([\w?]+)(?:\s+(.*))?$/.exec(line);
    expect(match, `unparseable Prisma field line: "${line}"`).not.toBeNull();
    if (!match) continue;
    fields.set(match[1], { type: match[2], attributes: match[3] ?? "" });
  }
  return fields;
}

interface SqlColumn {
  name: string;
  sqlType: string;
  notNull: boolean;
  defaultValue: string | null;
}

/** Strip SQL line comments so the reversal block is not read as DDL. */
function stripSqlComments(sql: string): string {
  return sql
    .split(/\r?\n/)
    .map((line) => line.replace(/--.*$/, ""))
    .join("\n");
}

function migrationColumns(): Map<string, SqlColumn> {
  const sql = stripSqlComments(migration);
  const match = /CREATE TABLE "ToneGateDrill" \(([\s\S]*?)\n\);/.exec(sql);
  expect(match, 'CREATE TABLE "ToneGateDrill" not found in migration').not.toBeNull();
  const body = match ? match[1] : "";

  const columns = new Map<string, SqlColumn>();
  for (const rawLine of body.split(/\r?\n/)) {
    const line = rawLine.trim().replace(/,$/, "");
    if (!line || line.startsWith("CONSTRAINT")) continue;
    const columnMatch = /^"(\w+)"\s+([A-Z]+(?:\(\d+\))?)(.*)$/.exec(line);
    expect(columnMatch, `unparseable SQL column line: "${line}"`).not.toBeNull();
    if (!columnMatch) continue;
    const rest = columnMatch[3];
    const defaultMatch = /DEFAULT\s+(\S+)/.exec(rest);
    columns.set(columnMatch[1], {
      name: columnMatch[1],
      sqlType: columnMatch[2],
      notNull: /\bNOT NULL\b/.test(rest),
      defaultValue: defaultMatch ? defaultMatch[1] : null,
    });
  }
  return columns;
}

describe("ToneGateDrill schema + migration shape (Story 29.1)", () => {
  const prismaFields = prismaModelFields("ToneGateDrill");
  const sqlColumns = migrationColumns();

  it("declares exactly the expected columns in both the Prisma model and the migration", () => {
    const expectedNames = EXPECTED_COLUMNS.map((column) => column.name).sort();
    expect([...prismaFields.keys()].sort()).toEqual(expectedNames);
    expect([...sqlColumns.keys()].sort()).toEqual(expectedNames);
  });

  it("matches every Prisma field to its migration column SQL type and nullability", () => {
    for (const expected of EXPECTED_COLUMNS) {
      const prismaField = prismaFields.get(expected.name);
      const sqlColumn = sqlColumns.get(expected.name);
      expect(prismaField, `Prisma field ${expected.name}`).toBeDefined();
      expect(sqlColumn, `SQL column ${expected.name}`).toBeDefined();
      if (!prismaField || !sqlColumn) continue;

      expect(prismaField.type, `Prisma type ${expected.name}`).toBe(expected.prismaType);
      expect(sqlColumn.sqlType, `SQL type ${expected.name}`).toBe(expected.sqlType);
      expect(sqlColumn.notNull, `NOT NULL ${expected.name}`).toBe(expected.notNull);
      if (expected.defaultValue !== undefined) {
        expect(sqlColumn.defaultValue, `DEFAULT ${expected.name}`).toBe(expected.defaultValue);
      } else {
        expect(sqlColumn.defaultValue, `no DEFAULT on ${expected.name}`).toBeNull();
      }
    }
  });

  it("makes id the primary key and maps @updatedAt/createdAt to NOT NULL timestamps", () => {
    expect(prismaFields.get("id")?.attributes).toContain("@id");
    expect(prismaFields.get("createdAt")?.attributes).toContain("@default(now())");
    expect(prismaFields.get("updatedAt")?.attributes).toContain("@updatedAt");
    expect(prismaFields.get("content_hash")?.attributes).toContain("@db.Char(64)");
    expect(stripSqlComments(migration)).toContain(
      'CONSTRAINT "ToneGateDrill_pkey" PRIMARY KEY ("id")',
    );
  });

  it("is additive-only with a documented reversal and touches no existing table", () => {
    expect(migration).toContain("ADDITIVE-ONLY");
    expect(migration).toContain('CREATE TABLE "ToneGateDrill"');
    const sql = stripSqlComments(migration);
    expect(sql).not.toMatch(/\b(DROP|ALTER|DELETE|UPDATE|TRUNCATE)\b/i);
    // The hand-written reversal lives in a comment (Prisma migrations are forward-only).
    expect(migration).toContain('DROP TABLE "ToneGateDrill";');
  });

  it("carries no scoring, pass/fail or threshold column (inert reference data)", () => {
    const forbidden = /score|pass|fail|threshold|attempt|result|grade/i;
    for (const name of sqlColumns.keys()) {
      expect(forbidden.test(name), `forbidden column "${name}"`).toBe(false);
    }
  });
});
