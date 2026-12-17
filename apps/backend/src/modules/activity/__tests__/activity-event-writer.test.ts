/**
 * @file apps/backend/src/modules/activity/__tests__/activity-event-writer.test.ts
 * @description "Sole writer" static test (Epic 32 / Story 32-3): scans
 * production backend source and asserts the only file touching
 * `prisma.activityEvent` is `ActivityEventRepository.ts`, and that no
 * production source outside the activity module references
 * `ActivityEventRepository`. Mirrors `tone-gate-pass-writer.test.ts` — tests,
 * `.spec`/`.d.ts` files and comment lines are skipped.
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BACKEND_ROOT = path.resolve(__dirname, "../../../..");
const SRC_ROOT = path.join(BACKEND_ROOT, "src");
const EXPECTED_WRITER = "src/modules/activity/repositories/ActivityEventRepository.ts";
const ACTIVITY_MODULE_DIR = "src/modules/activity/";
const WRITER_MARKER = "prisma.activityEvent";
const REPOSITORY_REFERENCE = "ActivityEventRepository";

function listProductionSources(dir: string): string[] {
  const files: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "__tests__") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...listProductionSources(full));
      continue;
    }
    if (
      entry.name.endsWith(".ts") &&
      !entry.name.endsWith(".test.ts") &&
      !entry.name.endsWith(".spec.ts") &&
      !entry.name.endsWith(".d.ts")
    ) {
      files.push(full);
    }
  }
  return files;
}

function fileContainsMarker(file: string, marker: string): boolean {
  const source = fs.readFileSync(file, "utf-8");
  for (const line of source.split(/\r?\n/)) {
    if (/^\s*(?:\/\/|\*|\/\*)/.test(line)) continue;
    if (line.includes(marker)) return true;
  }
  return false;
}

function collectActivityEventWriters(): string[] {
  const writers: string[] = [];
  for (const file of listProductionSources(SRC_ROOT)) {
    if (fileContainsMarker(file, WRITER_MARKER)) {
      writers.push(path.relative(BACKEND_ROOT, file).split(path.sep).join("/"));
    }
  }
  return writers.sort();
}

function collectCrossModuleRepositoryReferences(): string[] {
  const references: string[] = [];
  for (const file of listProductionSources(SRC_ROOT)) {
    const relative = path.relative(BACKEND_ROOT, file).split(path.sep).join("/");
    if (relative.startsWith(ACTIVITY_MODULE_DIR)) continue;
    if (fileContainsMarker(file, REPOSITORY_REFERENCE)) {
      references.push(relative);
    }
  }
  return references.sort();
}

describe("ActivityEvent sole writer (Story 32-3)", () => {
  it("only ActivityEventRepository.ts touches prisma.activityEvent in production code", () => {
    const writers = collectActivityEventWriters();

    expect(writers, `unexpected ActivityEvent writers: ${writers.join(", ")}`).toEqual([
      EXPECTED_WRITER,
    ]);
  });

  it("no production source outside the activity module references ActivityEventRepository", () => {
    const references = collectCrossModuleRepositoryReferences();

    expect(
      references,
      `unexpected cross-module ActivityEventRepository references: ${references.join(", ")}`,
    ).toEqual([]);
  });
});
