/**
 * @file apps/backend/src/modules/quiz/__tests__/quiz-answer-failed-item-migration.test.ts
 * @description Schema + migration-shape test for Epic 35 / Story 35-4: the
 *   hand-written `20261219091000_add_quiz_answer_failed_item` migration adds
 *   two nullable additive hint columns to `QuizAttemptAnswer`
 *   (`failedItemType`, `failedItemId`), with a commented reversal. Existing
 *   columns and rows stay valid (no defaults, no backfill, no drops).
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
  "prisma/migrations/20261219091000_add_quiz_answer_failed_item/migration.sql",
);

const schema = fs.readFileSync(SCHEMA_PATH, "utf-8");
const migration = fs.readFileSync(MIGRATION_PATH, "utf-8");

interface ExpectedColumn {
  name: string;
  prismaType: string;
  sqlType: string;
  notNull: boolean;
  defaultValue: string | null;
}

const EXPECTED_COLUMNS: ExpectedColumn[] = [
  {
    name: "failedItemType",
    prismaType: "String?",
    sqlType: "TEXT",
    notNull: false,
    defaultValue: null,
  },
  {
    name: "failedItemId",
    prismaType: "String?",
    sqlType: "TEXT",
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

describe("QuizAttemptAnswer failed-item columns schema + migration shape (Story 35-4)", () => {
  const answerFields = prismaModelFields("QuizAttemptAnswer");
  const addColumns = migrationAddColumns(migration);
  const strippedSql = stripSqlComments(migration);

  it("declares exactly the two nullable hint columns in both Prisma and SQL", () => {
    const expectedNames = EXPECTED_COLUMNS.map((column) => column.name).sort();
    for (const column of EXPECTED_COLUMNS) {
      expect(answerFields.has(column.name), `Prisma field ${column.name}`).toBe(true);
    }
    expect([...addColumns.keys()].sort()).toEqual(expectedNames);
  });

  it("matches every new Prisma field to its SQL type (existing rows stay valid)", () => {
    for (const expected of EXPECTED_COLUMNS) {
      const prismaField = answerFields.get(expected.name);
      const sqlColumn = addColumns.get(expected.name);
      expect(prismaField, `Prisma field ${expected.name}`).toBeDefined();
      expect(sqlColumn, `SQL column ${expected.name}`).toBeDefined();
      if (!prismaField || !sqlColumn) continue;

      expect(prismaField.type, `Prisma type ${expected.name}`).toBe(expected.prismaType);
      expect(prismaField.attributes, `no Prisma @default on ${expected.name}`).not.toContain(
        "@default",
      );
      expect(sqlColumn.sqlType, `SQL type ${expected.name}`).toBe(expected.sqlType);
      expect(sqlColumn.notNull, `nullability of ${expected.name}`).toBe(expected.notNull);
      expect(sqlColumn.defaultValue, `DEFAULT of ${expected.name}`).toBe(expected.defaultValue);
    }
  });

  it("leaves the existing answer columns and ReviewLog/ReviewItem untouched", () => {
    for (const column of [
      "id",
      "attemptId",
      "questionIndex",
      "pinyinInput",
      "selectedTone",
      "correctPinyin",
      "correctTone",
      "correct",
      "category",
    ]) {
      expect(answerFields.has(column), `existing field ${column}`).toBe(true);
    }
    expect(strippedSql).not.toMatch(/\bINDEX\b/i);
    expect(strippedSql).not.toContain('"ReviewLog"');
    expect(strippedSql).not.toContain('"ReviewItem"');
  });

  it("is additive-only ALTER TABLE ... ADD COLUMN with a commented reversal", () => {
    expect(migration).toContain("ADDITIVE-ONLY");
    expect(migration).toContain('ALTER TABLE "QuizAttemptAnswer"');
    const statements = strippedSql
      .split(";")
      .map((statement) => statement.trim())
      .filter(Boolean);
    expect(statements).toHaveLength(1);
    expect(statements[0]).toMatch(/^ALTER TABLE "QuizAttemptAnswer"\s+ADD COLUMN/);
    expect(strippedSql).not.toMatch(/\b(DROP|DELETE|UPDATE|TRUNCATE|RENAME|CREATE)\b/i);
    expect(strippedSql).not.toMatch(/\bALTER COLUMN\b/i);

    for (const column of EXPECTED_COLUMNS) {
      const reversalPattern = new RegExp(`--[^\\n]*DROP COLUMN "${column.name}"`);
      expect(migration, `commented reversal for ${column.name}`).toMatch(reversalPattern);
    }
  });
});
