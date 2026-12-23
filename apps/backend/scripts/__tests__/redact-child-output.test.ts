/**
 * @file apps/backend/scripts/__tests__/redact-child-output.test.ts
 * @description Unit tests for the child-output redaction shared by `run-against-test-db.ts` and
 *   `migrate-test-db.ts` (pure, no database contact). Prisma quotes the datasource host with backticks in
 *   its connection errors, and older output quotes it with double quotes; both forms must be redacted,
 *   and no host string may survive into the printed text.
 */
import { describe, it, expect } from "vitest";
import { redactChildOutput } from "../database/redact-child-output.js";

const BACKTICK_HOST = "host.example.invalid:5432";
const DOUBLE_QUOTE_HOST = "other-host.example.invalid:5432";

describe("redactChildOutput", () => {
  it("redacts a backtick host in a Prisma connection error and does not print the host", () => {
    const text =
      "Error: P1001: Can't reach database server at `" +
      BACKTICK_HOST +
      "`\n\nPlease make sure your database server is running at `" +
      BACKTICK_HOST +
      "`.";

    const out = redactChildOutput(text);

    expect(out).toContain("at `<redacted-host>`");
    expect(out).not.toContain("host.example.invalid");
    expect(out).not.toContain(BACKTICK_HOST);
  });

  it("still redacts a double-quoted host", () => {
    const out = redactChildOutput(`cannot connect at "${DOUBLE_QUOTE_HOST}"`);

    expect(out).toContain('at "<redacted-host>"');
    expect(out).not.toContain("other-host.example.invalid");
  });

  it("redacts a connection string", () => {
    const out = redactChildOutput(
      "failed for postgresql://host.example.invalid:5432/db?sslmode=require",
    );

    expect(out).toContain("<redacted-url>");
    expect(out).not.toContain("not-a-secret");
    expect(out).not.toContain("host.example.invalid");
  });

  it("leaves text with no host or URL unchanged", () => {
    const text = "migrations applied: 12 of 12";

    expect(redactChildOutput(text)).toBe(text);
  });
});
