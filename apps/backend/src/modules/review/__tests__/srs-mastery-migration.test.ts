/**
 * @file apps/backend/src/modules/review/__tests__/srs-mastery-migration.test.ts
 * @description Schema + migration-shape test for Epic 35 / Story 35-2: the
 *   hand-written `20261219090000_add_srs_mastery_columns` migration adds four
 *   additive mastery-backing columns to `SrsCardState`, with defaults keeping
 *   existing rows valid and a commented reversal. `ReviewItem` and the
 *   four-column unique index are untouched.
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
  "prisma/migrations/20261219090000_add_srs_mastery_columns/migration.sql",
);

const schema = fs.readFileSync(SCHEMA_PATH, "utf-8");
const migration = fs.readFileSync(MIGRATION_PATH, "utf-8");

interface ExpectedColumn {
  name: string;
  prismaType: string;
  prismaDefault: string | null;
  sqlType: string;
  notNull: boolean;
  defaultValue: string | null;
}

const EXPECTED_COLUMNS: ExpectedColumn[] = [
  {
    name: "stabilityDays",
    prismaType: "Float",
    prismaDefault: "@default(0)",
    sqlType: "DOUBLE PRECISION",
    notNull: true,
    defaultValue: "0",
  },
  {
    name: "productionSuccessCount",
    prismaType: "Int",
    prismaDefault: "@default(0)",
    sqlType: "INTEGER",
    notNull: true,
    defaultValue: "0",
  },
  {
    name: "productionSessionCount",
    prismaType: "Int",
    prismaDefault: "@default(0)",
    sqlType: "INTEGER",
    notNull: true,
    defaultValue: "0",
  },
  {
    name: "lastProductionAt",
    prismaType: "DateTime?",
    prismaDefault: null,
    sqlType: "TIMESTAMP",
    notNull: false,
    defaultValue: null,
  },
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
    const match = /^(\w+)\s+((?:Unsupported\("[^"]*"\)|\w+)\??)(?:\s+(.*))?$/.exec(line);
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
  const pattern =
    /ADD COLUMN\s+(?:IF NOT EXISTS\s+)?"(\w+)"\s+([A-Z]+(?:\s+PRECISION)?)([^,\n;]*)/g;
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

describe("SrsCardState mastery columns schema + migration shape (Story 35-2)", () => {
  const srsFields = prismaModelFields("SrsCardState");
  const addColumns = migrationAddColumns(migration);
  const strippedSql = stripSqlComments(migration);

  it("declares exactly the four mastery columns in both Prisma and SQL", () => {
    const expectedNames = EXPECTED_COLUMNS.map((column) => column.name).sort();
    for (const column of EXPECTED_COLUMNS) {
      expect(srsFields.has(column.name), `Prisma field ${column.name}`).toBe(true);
    }
    expect([...addColumns.keys()].sort()).toEqual(expectedNames);
  });

  it("matches every new Prisma field to its SQL type and default (existing rows stay valid)", () => {
    for (const expected of EXPECTED_COLUMNS) {
      const prismaField = srsFields.get(expected.name);
      const sqlColumn = addColumns.get(expected.name);
      expect(prismaField, `Prisma field ${expected.name}`).toBeDefined();
      expect(sqlColumn, `SQL column ${expected.name}`).toBeDefined();
      if (!prismaField || !sqlColumn) continue;

      expect(prismaField.type, `Prisma type ${expected.name}`).toBe(expected.prismaType);
      if (expected.prismaDefault) {
        expect(prismaField.attributes, `Prisma default on ${expected.name}`).toContain(
          expected.prismaDefault,
        );
      } else {
        expect(prismaField.attributes, `no Prisma @default on ${expected.name}`).not.toContain(
          "@default",
        );
      }
      expect(sqlColumn.sqlType, `SQL type ${expected.name}`).toBe(expected.sqlType);
      expect(sqlColumn.notNull, `nullability of ${expected.name}`).toBe(expected.notNull);
      expect(sqlColumn.defaultValue, `DEFAULT of ${expected.name}`).toBe(expected.defaultValue);
    }
  });

  it("leaves the four-column unique index and ReviewItem untouched", () => {
    expect(schema).toContain("@@unique([userId, itemType, itemId, skillDimension])");
    expect(schema).toMatch(/model ReviewItem \{/);
    expect(schema).toContain("@@unique([userId, itemType, itemId])");
    expect(strippedSql).not.toMatch(/\bINDEX\b/i);
    expect(strippedSql).not.toContain("skillDimension");
    expect(strippedSql).not.toContain('"ReviewItem"');
  });

  it("is additive-only ALTER TABLE ... ADD COLUMN with a commented reversal", () => {
    expect(migration).toContain("ADDITIVE-ONLY");
    expect(migration).toContain('ALTER TABLE "SrsCardState"');
    const statements = strippedSql
      .split(";")
      .map((statement) => statement.trim())
      .filter(Boolean);
    expect(statements).toHaveLength(1);
    expect(statements[0]).toMatch(/^ALTER TABLE "SrsCardState"\s+ADD COLUMN/);
    expect(strippedSql).not.toMatch(/\b(DROP|DELETE|UPDATE|TRUNCATE|RENAME|CREATE)\b/i);
    expect(strippedSql).not.toMatch(/\bALTER COLUMN\b/i);

    for (const column of EXPECTED_COLUMNS) {
      const reversalPattern = new RegExp(`--[^\\n]*DROP COLUMN "${column.name}"`);
      expect(migration, `commented reversal for ${column.name}`).toMatch(reversalPattern);
    }
  });
});
