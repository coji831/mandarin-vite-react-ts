/**
 * @file apps/backend/src/modules/exam-prep/__tests__/exam-prep-counts.test.ts
 * @description Story 46-4 AC3: level labels and counts come from the 2025 series
 *   (`hsk-word-counts.js`) with no 2021-draft label, and the S-16 measured HSK 1-2 dataset counts
 *   are locked fixtures (no manifest edit).
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { HSK_COUNTS } from "@mandarin/shared-constants";
import { levelLabelFor } from "../services/ExamMockService.js";
import {
  LOCKED_2025_RECOGNITION_CHARACTERS,
  LOCKED_2025_WORD_LABELS,
  LOCKED_HSK12_DATASET,
} from "./fixtures/hsk-exam-counts.fixture.js";

const SEED_DIR = path.resolve(process.cwd(), "../../content/seed/phase2");
const readJson = <T>(file: string): T =>
  JSON.parse(fs.readFileSync(path.join(SEED_DIR, file), "utf-8")) as T;

describe("exam-prep level labels (Story 46-4 AC3)", () => {
  it("labels levels 1-6 from the 2025 series, matching the locked fixture", () => {
    const labels = [1, 2, 3, 4, 5, 6].map((level) => levelLabelFor(level, "2025"));
    expect(labels.map((l) => l.cumulativeWords)).toEqual([...LOCKED_2025_WORD_LABELS]);
    expect(labels.map((l) => l.recognitionCharacters)).toEqual([
      ...LOCKED_2025_RECOGNITION_CHARACTERS,
    ]);
    expect(labels.every((l) => l.syllabus === "2025")).toBe(true);
  });

  it("carries no 2021-draft label or count", () => {
    const serialized = JSON.stringify([1, 2, 3, 4, 5, 6].map((l) => levelLabelFor(l, "2025")));
    expect(serialized).not.toContain("2021");
    const draftWords = HSK_COUNTS["2021-draft"].words.slice(1, 7);
    const labelWords = [1, 2, 3, 4, 5, 6].map((l) => levelLabelFor(l, "2025").cumulativeWords);
    labelWords.forEach((words, index) => expect(words).not.toBe(draftWords[index]));
  });
});

describe("HSK 1-2 dataset counts (S-16 locked fixtures)", () => {
  const junction = readJson<Array<{ wordId: string; hskLevel: number }>>("word-hsk-levels.json");
  const words = readJson<
    Array<{
      id: string;
      simplified: string | null;
      pinyin: string | null;
      meaning: string | null;
    }>
  >("words.json");
  const hsk12 = junction.filter((row) => row.hskLevel === 1 || row.hskLevel === 2);
  const distinct = new Set(hsk12.map((row) => row.wordId));

  it("measures the junction and distinct counts the epic recorded", () => {
    expect(junction).toHaveLength(LOCKED_HSK12_DATASET.junctionRowsAllLevels);
    expect(hsk12).toHaveLength(LOCKED_HSK12_DATASET.junctionRowsHsk12);
    expect(distinct.size).toBe(LOCKED_HSK12_DATASET.distinctWordsHsk12);
  });

  it("measures the authored exam-item pool (glyph, pinyin and meaning present)", () => {
    const usable = words.filter((w) => distinct.has(w.id) && w.simplified && w.pinyin && w.meaning);
    expect(usable).toHaveLength(LOCKED_HSK12_DATASET.authoredItemWordsHsk12);
  });
});
