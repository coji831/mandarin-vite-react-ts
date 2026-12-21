/**
 * @file apps/backend/src/modules/review/services/__tests__/RecognitionProjection.test.ts
 * @description Epic 27 / Story 27-4 — `CharacterProgress` is a pure projection of
 * the recognition SRS rows, and exactly one module writes it.
 */
import { describe, it, expect, vi } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
  recomputeCharacterProgress,
  projectWordRecognition,
  type RecognitionSourceRow,
} from "../RecognitionProjection.js";

const NEXT_WEEK = new Date("2026-12-20T00:00:00.000Z");
const NEXT_MONTH = new Date("2027-01-13T00:00:00.000Z");

function row(overrides: Partial<RecognitionSourceRow> = {}): RecognitionSourceRow {
  return {
    studyCount: 1,
    correctCount: 1,
    lapses: 0,
    nextReview: NEXT_WEEK,
    intervalDays: 2,
    ...overrides,
  };
}

describe("recomputeCharacterProgress (Story 27-4)", () => {
  it("returns a zeroed projection for a character with no recognition rows", () => {
    expect(recomputeCharacterProgress([])).toEqual({
      studyCount: 0,
      correctCount: 0,
      confidence: 0,
      nextReview: null,
      currentDelay: null,
      lapseCount: 0,
    });
  });

  it("mirrors a single row", () => {
    const projection = recomputeCharacterProgress([row({ studyCount: 4, correctCount: 3 })]);

    expect(projection).toEqual({
      studyCount: 4,
      correctCount: 3,
      confidence: 0.75,
      nextReview: NEXT_WEEK,
      currentDelay: 2,
      lapseCount: 0,
    });
  });

  it("sums counts and lapses across the words a character appears in, taking the earliest due date", () => {
    const projection = recomputeCharacterProgress([
      row({ studyCount: 2, correctCount: 1, lapses: 1, nextReview: NEXT_MONTH, intervalDays: 8 }),
      row({ studyCount: 1, correctCount: 1, lapses: 0, nextReview: NEXT_WEEK, intervalDays: 2 }),
    ]);

    expect(projection).toEqual({
      studyCount: 3,
      correctCount: 2,
      confidence: 2 / 3,
      nextReview: NEXT_WEEK,
      currentDelay: 2,
      lapseCount: 1,
    });
  });

  it("treats a zero intervalDays (learning step, scheduled_days 0) as a real delay, not as missing", () => {
    const projection = recomputeCharacterProgress([
      row({ studyCount: 1, correctCount: 0, intervalDays: 0, nextReview: NEXT_WEEK }),
      row({ studyCount: 1, correctCount: 1, intervalDays: 3, nextReview: NEXT_MONTH }),
    ]);

    expect(projection.currentDelay).toBe(0);
    expect(projection.confidence).toBe(0.5);
  });
});

describe("projectWordRecognition (Story 27-4)", () => {
  function txWith({
    characters,
    containingWords,
    srsRows,
  }: {
    characters: string[];
    containingWords: string[];
    srsRows: RecognitionSourceRow[];
  }) {
    return {
      wordCharacter: {
        findMany: vi
          .fn()
          .mockResolvedValueOnce(characters.map((characterId) => ({ characterId })))
          .mockResolvedValue(containingWords.map((wordId) => ({ wordId }))),
      },
      srsCardState: { findMany: vi.fn().mockResolvedValue(srsRows) },
      characterProgress: { upsert: vi.fn().mockResolvedValue({}) },
    };
  }

  it("upserts one projection per character of the rated word", async () => {
    const tx = txWith({
      characters: ["ch_1", "ch_2"],
      containingWords: ["w_1"],
      srsRows: [row({ studyCount: 3, correctCount: 2 })],
    });

    await projectWordRecognition(tx as never, { userId: "user123", wordId: "w_1" });

    expect(tx.characterProgress.upsert).toHaveBeenCalledTimes(2);
    expect(tx.characterProgress.upsert).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        where: { userId_characterId: { userId: "user123", characterId: "ch_1" } },
        update: expect.objectContaining({ studyCount: 3, correctCount: 2, confidence: 2 / 3 }),
      }),
    );
  });

  it("filters the recomputation to the recognition dimension", async () => {
    const tx = txWith({ characters: ["ch_1"], containingWords: ["w_1", "w_2"], srsRows: [] });

    await projectWordRecognition(tx as never, { userId: "user123", wordId: "w_1" });

    expect(tx.srsCardState.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          userId: "user123",
          itemType: "word",
          skillDimension: "digital_recognition",
          itemId: { in: ["w_1", "w_2"] },
        }),
      }),
    );
  });
});

describe("one writer for CharacterProgress (Story 27-4)", () => {
  function sourceFiles(dir: string): string[] {
    return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) return sourceFiles(full);
      return entry.name.endsWith(".ts") && !entry.name.endsWith(".test.ts") ? [full] : [];
    });
  }

  it("is the only module that mutates the table", () => {
    const root = path.resolve(process.cwd(), "src");
    const mutating =
      /\.characterProgress\.(createMany|create|upsert|updateMany|update|deleteMany|delete)\(/;

    const writers = sourceFiles(root).filter((file) =>
      mutating.test(fs.readFileSync(file, "utf-8")),
    );

    expect(writers.map((file) => path.relative(root, file).replace(/\\/g, "/"))).toEqual([
      "modules/review/services/RecognitionProjection.ts",
    ]);
  });
});
