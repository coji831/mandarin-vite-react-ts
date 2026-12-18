/**
 * @file apps/backend/src/modules/ai/__tests__/ai-call-log-sole-writer.test.ts
 * @description "Sole writer" static test (Epic 34 / Story 34-3): scans
 * production backend source and asserts the only file touching
 * `prisma.aICallLog` is `AICallLogRepository.ts`, and that no production
 * source outside the ai module references `AICallLogRepository`.
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BACKEND_ROOT = path.resolve(__dirname, "../../../..");
const SRC_ROOT = path.join(BACKEND_ROOT, "src");
const EXPECTED_WRITER = "src/modules/ai/repositories/ai-call-log.repository.ts";
const AI_MODULE_DIR = "src/modules/ai/";
const WRITER_MARKER = "prisma.aICallLog";
const REPOSITORY_REFERENCE = "AICallLogRepository";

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

function collectWriters(): string[] {
  const writers: string[] = [];
  for (const file of listProductionSources(SRC_ROOT)) {
    if (fileContainsMarker(file, WRITER_MARKER)) {
      writers.push(path.relative(BACKEND_ROOT, file).split(path.sep).join("/"));
    }
  }
  return writers.sort();
}

function collectCrossModuleReferences(): string[] {
  const references: string[] = [];
  for (const file of listProductionSources(SRC_ROOT)) {
    const relative = path.relative(BACKEND_ROOT, file).split(path.sep).join("/");
    if (relative.startsWith(AI_MODULE_DIR)) continue;
    if (fileContainsMarker(file, REPOSITORY_REFERENCE)) {
      references.push(relative);
    }
  }
  return references.sort();
}

describe("AICallLog sole writer (Story 34-3)", () => {
  it("only AICallLogRepository.ts touches prisma.aICallLog in production code", () => {
    expect(collectWriters()).toEqual([EXPECTED_WRITER]);
  });

  it("no production source outside the ai module references AICallLogRepository", () => {
    expect(collectCrossModuleReferences()).toEqual([]);
  });
});
