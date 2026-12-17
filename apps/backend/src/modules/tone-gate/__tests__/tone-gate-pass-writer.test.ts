/**
 * @file apps/backend/src/modules/tone-gate/__tests__/tone-gate-pass-writer.test.ts
 * @description "Sole writer" static test (Epic 31 / Story 31-4): scans
 * production backend source for Prisma writes to `PhaseGate.toneGatePassed` /
 * `toneGatePassedAt` and asserts the only production file that writes them is
 * `ToneGateRepository.ts`. Read-only `select` projections are ignored.
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BACKEND_ROOT = path.resolve(__dirname, "../../../..");
const SRC_ROOT = path.join(BACKEND_ROOT, "src");
const EXPECTED_WRITER = "src/modules/tone-gate/repositories/ToneGateRepository.ts";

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

function collectPassWriters(): string[] {
  const writers: string[] = [];
  for (const file of listProductionSources(SRC_ROOT)) {
    const source = fs.readFileSync(file, "utf-8");
    let writes = false;
    for (const line of source.split(/\r?\n/)) {
      if (/^\s*(?:\/\/|\*|\/\*)/.test(line)) continue;
      if (/\bselect\s*:/.test(line)) continue;
      if (/toneGatePassed(?:At)?\s*:/.test(line)) {
        writes = true;
        break;
      }
    }
    if (writes) {
      writers.push(path.relative(BACKEND_ROOT, file).split(path.sep).join("/"));
    }
  }
  return writers.sort();
}

describe("PhaseGate tone-gate pass sole writer (Story 31-4)", () => {
  it("only ToneGateRepository.ts writes toneGatePassed / toneGatePassedAt in production code", () => {
    const writers = collectPassWriters();

    expect(writers, `unexpected pass writers: ${writers.join(", ")}`).toEqual([EXPECTED_WRITER]);
  });
});
