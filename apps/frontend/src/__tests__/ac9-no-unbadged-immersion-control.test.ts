// @vitest-environment node
/**
 * @file __tests__/ac9-no-unbadged-immersion-control.test.ts
 * @description Epic 35 / Story 35-15 (AC9) — assertion gate: no unbadged
 * "immersion" control exists anywhere in the frontend source (review,
 * dashboard and quiz surfaces included). A present match is allowed only when
 * the same control is badged "Mid-Size Roadmap"; today there are zero matches.
 *
 * This is a source-tree grep assertion (the machine-checkable half of AC9):
 * the rendered-surface RTL assertions live beside the surfaces themselves in
 * `pages/practices/__tests__/ReviewPage.test.tsx` and
 * `features/review/components/__tests__/ReviewComplete.test.tsx`.
 *
 * Scope: every production `.ts` / `.tsx` / `.css` file under
 * `apps/frontend/src` (test files and `__tests__` folders excluded — this
 * assertion file itself names the banned word). The scanner also proves it
 * actually walked the tree, so an empty file list can never pass silently.
 */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const here = path.dirname(fileURLToPath(import.meta.url));
const SRC_ROOT = path.resolve(here, "..");

const SOURCE_EXTENSIONS = new Set([".ts", ".tsx", ".css"]);
const BADGE_COPY = "Mid-Size Roadmap";
const IMMERSION = /immersion/i;

function isTestPath(relativePath: string): boolean {
  const segments = relativePath.split(/[\\/]/);
  if (segments.includes("__tests__")) return true;
  const basename = segments[segments.length - 1] ?? "";
  return /\.(test|spec)\.[cm]?[jt]sx?$/.test(basename);
}

function collectSourceFiles(dir: string): string[] {
  const files: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectSourceFiles(fullPath));
      continue;
    }
    if (!SOURCE_EXTENSIONS.has(path.extname(entry.name))) continue;
    if (isTestPath(path.relative(SRC_ROOT, fullPath))) continue;
    files.push(fullPath);
  }
  return files;
}

const SOURCE_FILES = collectSourceFiles(SRC_ROOT);

describe("AC9 — no unbadged immersion control", () => {
  it("scans the real frontend source tree (sanity guard)", () => {
    expect(SOURCE_FILES.length).toBeGreaterThan(100);
    const normalized = SOURCE_FILES.map((file) =>
      path.relative(SRC_ROOT, file).split(path.sep).join("/"),
    );
    expect(normalized).toContain("pages/practices/ReviewPage.tsx");
  });

  it("finds no control matching /immersion/i unless it is badged 'Mid-Size Roadmap'", () => {
    const violations: string[] = [];

    for (const file of SOURCE_FILES) {
      const lines = readFileSync(file, "utf8").split(/\r?\n/);
      lines.forEach((line, index) => {
        if (!IMMERSION.test(line)) return;
        // The badge text may sit on the element itself or an adjacent line of
        // the same control block; anything else is an unbadged immersion link.
        const context = lines.slice(Math.max(0, index - 2), index + 3).join("\n");
        if (!context.includes(BADGE_COPY)) {
          violations.push(`${path.relative(SRC_ROOT, file)}:${index + 1}: ${line.trim()}`);
        }
      });
    }

    expect(violations, violations.join("\n")).toEqual([]);
  });
});
