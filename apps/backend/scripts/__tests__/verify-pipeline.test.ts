/**
 * @file apps/backend/scripts/__tests__/verify-pipeline.test.ts
 * @description Unit tests for the `countManifestEntries()` manifest heuristic
 *   in verify-pipeline.ts (Epic 29 / Story 29.1): array files, envelope
 *   objects, nested bank maps, and a future case where a secondary top-level
 *   array grows larger than the primary collection.
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { countManifestEntries } from "../verify/verify-pipeline.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "../../../../");
const TONE_GATE_DRILLS = path.join(REPO_ROOT, "content/seed/phase2/tone-gate-drills.json");

describe("countManifestEntries", () => {
  it("counts plain array files by their row count", () => {
    expect(countManifestEntries([])).toBe(0);
    expect(countManifestEntries([{ id: "gate-01" }, { id: "gate-02" }])).toBe(2);
  });

  it("counts an envelope object by its primary top-level array", () => {
    expect(
      countManifestEntries({
        generatedAt: "2026-12-14T00:00:00.000Z",
        patterns: new Array(21).fill({}),
      }),
    ).toBe(21);
  });

  it("returns 0 for null, primitives and objects with no array collections", () => {
    expect(countManifestEntries(null)).toBe(0);
    expect(countManifestEntries(undefined)).toBe(0);
    expect(countManifestEntries("not-an-object")).toBe(0);
    expect(countManifestEntries(42)).toBe(0);
    expect(countManifestEntries({ meta: { version: 1 }, total: 3 })).toBe(0);
  });

  it("sums the arrays of a nested bank map (quiz-formats shape)", () => {
    expect(
      countManifestEntries({
        formats: {
          "audio-to-pinyin-tone": new Array(10).fill({}),
          "ime-simulator": new Array(30).fill({}),
        },
      }),
    ).toBe(40);
  });

  it("picks the largest top-level array and follows a future larger secondary array", () => {
    // Today's shape: the primary collection is the larger array.
    expect(
      countManifestEntries({
        patterns: new Array(21).fill({}),
        tags: new Array(2).fill({}),
      }),
    ).toBe(21);

    // Future authoring change: a secondary array grows past the primary one —
    // the heuristic follows the largest collection instead of a hard-coded key.
    expect(
      countManifestEntries({
        patterns: new Array(2).fill({}),
        tags: new Array(30).fill({}),
      }),
    ).toBe(30);
  });

  it("counts the tone-gate drill dataset as its 20 top-level rows", () => {
    const data = JSON.parse(fs.readFileSync(TONE_GATE_DRILLS, "utf-8")) as unknown;
    expect(countManifestEntries(data)).toBe(20);
  });
});
