/**
 * @file apps/backend/tests/integration/word-hsk-level-seed.test.ts
 * @description Data guard for Epic 27 / Story 27-6 — the junction file keeps one
 * row per (word, level), so the 99 genuine multi-level tags survive. Reads files
 * only: no database, no seed run.
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

const CONTENT = path.resolve(process.cwd(), "../../content/seed");

interface WordRow {
  id: string;
  simplified: string | null;
}

interface HskRow {
  wordId: string;
  hskLevel: number;
}

const words: WordRow[] = JSON.parse(
  fs.readFileSync(path.join(CONTENT, "phase2/words.json"), "utf-8"),
);
const junction: HskRow[] = JSON.parse(
  fs.readFileSync(path.join(CONTENT, "phase2/word-hsk-levels.json"), "utf-8"),
);

describe("WordHskLevel seed (Story 27-6)", () => {
  it("holds one row per (word, level) — 10,943 words + 99 multi-level tags", () => {
    expect(words).toHaveLength(10943);
    expect(junction).toHaveLength(11042);

    const pairs = new Set(junction.map((row) => `${row.wordId}:${row.hskLevel}`));
    expect(pairs.size).toBe(junction.length);
  });

  it("keeps both tags for a word introduced at two levels", () => {
    const bai = words.find((word) => word.simplified === "\u767d");

    expect(bai).toBeDefined();
    expect(
      junction
        .filter((row) => row.wordId === bai!.id)
        .map((row) => row.hskLevel)
        .sort((a, b) => a - b),
    ).toEqual([1, 3]);
  });

  it("tags every word at least once at a level from 1 to 9", () => {
    const tagged = new Set(junction.map((row) => row.wordId));

    expect(tagged.size).toBe(10943);
    expect(junction.every((row) => row.hskLevel >= 1 && row.hskLevel <= 9)).toBe(true);
  });
});
