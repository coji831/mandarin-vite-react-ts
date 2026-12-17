/**
 * @file apps/backend/src/shared/observability/__tests__/console-hygiene.test.ts
 * @description Source-scan guard for console hygiene (Epic 33 / Story 33-9,
 *   AC1): backend production sources under `apps/backend/src` must contain zero
 *   `console.*` calls because the structured logger writes JSON lines directly
 *   to `process.stdout` / `process.stderr`. Mirrors the activity-retention
 *   "no setInterval" source-scan test (walk the source tree, skip tests and
 *   `__tests__`, scan stripped code).
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SRC_ROOT = path.resolve(__dirname, "../../..");

const TEST_DIRECTORY_NAMES = new Set(["__tests__", "node_modules"]);
const TEST_FILE_PATTERN = /\.(?:test|spec)\.(?:ts|js|mts|cts|mjs|cjs)$/;
const SOURCE_FILE_PATTERN = /\.(?:ts|js|mts|cts|mjs|cjs)$/;
const CONSOLE_CALL_PATTERN = /\bconsole\s*(?:\.\s*[A-Za-z_$]|\[)/;

function isProductionSourceFile(name: string): boolean {
  return SOURCE_FILE_PATTERN.test(name) && !TEST_FILE_PATTERN.test(name);
}

function productionSources(dir: string): Array<{ file: string; source: string }> {
  const files: Array<{ file: string; source: string }> = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (TEST_DIRECTORY_NAMES.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...productionSources(full));
      continue;
    }
    if (isProductionSourceFile(entry.name)) {
      files.push({ file: full, source: fs.readFileSync(full, "utf-8") });
    }
  }
  return files;
}

/**
 * Blank out block and line comments while preserving line numbers, so a
 * documented mention of `console.*` (e.g. the logger's own doc block) is not
 * reported as a call site. `//` preceded by `:` (URLs inside strings) is kept.
 */
function codeLines(source: string): string[] {
  const withoutBlockComments = source.replace(/\/\*[\s\S]*?\*\//g, (comment) =>
    comment.replace(/[^\r\n]/g, " "),
  );
  return withoutBlockComments.split(/\r?\n/).map((line) => line.replace(/(^|[^:])\/\/.*$/, "$1"));
}

function findConsoleOffenders(srcRoot: string, displayPrefix = ""): string[] {
  const offenders: string[] = [];
  for (const { file, source } of productionSources(srcRoot)) {
    const relative = path.relative(srcRoot, file).replace(/\\/g, "/");
    const lines = codeLines(source);
    lines.forEach((line, index) => {
      if (CONSOLE_CALL_PATTERN.test(line)) {
        offenders.push(`${displayPrefix}${relative}:${index + 1} ${line.trim()}`);
      }
    });
  }
  return offenders;
}

describe("console hygiene source scan (Story 33-9, AC1)", () => {
  it("walks a non-empty set of backend production sources", () => {
    expect(fs.existsSync(SRC_ROOT)).toBe(true);
    expect(productionSources(SRC_ROOT).length).toBeGreaterThan(0);
  });

  it("contains zero console.* calls in backend production sources", () => {
    const offenders = findConsoleOffenders(SRC_ROOT, "apps/backend/src/");
    const message =
      offenders.length === 0
        ? ""
        : `Failed to enforce console hygiene: found console.* usage in backend production sources:\n${offenders.join("\n")}`;
    expect(offenders, message).toEqual([]);
  });

  it("ignores commented-out mentions of console.* while flagging real call sites", () => {
    const fixtureDir = fs.mkdtempSync(path.join(os.tmpdir(), "console-hygiene-"));
    try {
      fs.writeFileSync(
        path.join(fixtureDir, "clean.ts"),
        [
          "/** Logger writes via process.stdout.write — keeps console.* out of src. */",
          "// console.log('commented out');",
          "const url = 'https://example.com//path';",
          "export const value = url.length;",
        ].join("\n"),
      );
      fs.writeFileSync(
        path.join(fixtureDir, "dirty.ts"),
        ["export function emit(): void {", "  console.warn('leak');", "}"].join("\n"),
      );
      fs.mkdirSync(path.join(fixtureDir, "__tests__"));
      fs.writeFileSync(
        path.join(fixtureDir, "__tests__", "ignored.test.ts"),
        "console.log('test-only');",
      );

      const offenders = findConsoleOffenders(fixtureDir);
      expect(offenders).toHaveLength(1);
      expect(offenders[0]).toContain("dirty.ts:2");
      expect(offenders[0]).toContain("console.warn('leak');");
    } finally {
      fs.rmSync(fixtureDir, { recursive: true, force: true });
    }
  });
});
