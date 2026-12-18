/**
 * Epic 35 / Story 35-1 — mastery seam contract.
 * Pins the locked audio_spoken predicate boundaries, the studied-set key
 * builder, frozen constants, barrel re-export identity and .d.ts parity.
 */
import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as barrel from "../index.js";
import { MASTERY_THRESHOLDS, isMastered, getStudiedSet } from "../mastery.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DTS_SOURCE = fs.readFileSync(path.resolve(__dirname, "../index.d.ts"), "utf-8");

const MASTERED_ROW = {
  skillDimension: "audio_spoken",
  stabilityDays: 21,
  productionSuccessCount: 3,
  productionSessionCount: 2,
};

describe("mastery seam contract (Epic 35 / Story 35-1)", () => {
  it("declares and freezes the locked audio_spoken thresholds", () => {
    expect(MASTERY_THRESHOLDS).toEqual({
      audio_spoken: { minStabilityDays: 21, minSuccessfulProductions: 3, minSessions: 2 },
    });
    expect(Object.isFrozen(MASTERY_THRESHOLDS)).toBe(true);
    expect(Object.isFrozen(MASTERY_THRESHOLDS.audio_spoken)).toBe(true);
  });

  it("accepts the exact threshold row", () => {
    expect(isMastered(MASTERED_ROW)).toBe(true);
  });

  it("pins the stability boundary at 21 days (20.99 false / 21 true)", () => {
    expect(isMastered({ ...MASTERED_ROW, stabilityDays: 20.99 })).toBe(false);
    expect(isMastered({ ...MASTERED_ROW, stabilityDays: 21 })).toBe(true);
  });

  it("pins the production boundary at 3 (2 false / 3 true)", () => {
    expect(isMastered({ ...MASTERED_ROW, productionSuccessCount: 2 })).toBe(false);
    expect(isMastered({ ...MASTERED_ROW, productionSuccessCount: 3 })).toBe(true);
  });

  it("pins the session boundary at 2 (1 false / 2 true)", () => {
    expect(isMastered({ ...MASTERED_ROW, productionSessionCount: 1 })).toBe(false);
    expect(isMastered({ ...MASTERED_ROW, productionSessionCount: 2 })).toBe(true);
  });

  it("is false for non-audio_spoken, null/undefined dimensions and null evidence", () => {
    for (const skillDimension of ["digital_recognition", "handwriting", "grammar_usage"]) {
      expect(isMastered({ ...MASTERED_ROW, skillDimension })).toBe(false);
    }
    expect(isMastered({ ...MASTERED_ROW, skillDimension: null })).toBe(false);
    expect(isMastered({ ...MASTERED_ROW, skillDimension: undefined })).toBe(false);
    expect(
      isMastered({ stabilityDays: 21, productionSuccessCount: 3, productionSessionCount: 2 }),
    ).toBe(false);
    expect(isMastered(null)).toBe(false);
    expect(isMastered(undefined)).toBe(false);
  });

  it("treats missing or null evidence fields as zero", () => {
    expect(isMastered({ skillDimension: "audio_spoken" })).toBe(false);
    expect(
      isMastered({
        skillDimension: "audio_spoken",
        stabilityDays: null,
        productionSuccessCount: 3,
        productionSessionCount: 2,
      }),
    ).toBe(false);
    expect(
      isMastered({
        skillDimension: "audio_spoken",
        stabilityDays: 21,
        productionSessionCount: 2,
      }),
    ).toBe(false);
    expect(
      isMastered({ skillDimension: "audio_spoken", stabilityDays: 21, productionSuccessCount: 3 }),
    ).toBe(false);
  });

  it("builds studied-set keys over studyCount > 0 rows only", () => {
    const rows = [
      { itemType: "word", itemId: "w_1", skillDimension: "digital_recognition", studyCount: 4 },
      {
        itemType: "character-radical",
        itemId: "ch_1",
        skillDimension: "handwriting",
        studyCount: 1,
      },
      { itemType: "pinyin-syllable", itemId: "p_1", skillDimension: "audio_spoken", studyCount: 0 },
      { itemType: "radical", itemId: "r_1", skillDimension: null, studyCount: 2 },
    ];

    const studied = getStudiedSet(rows);
    expect([...studied]).toEqual(["word:w_1", "character-radical:ch_1", "radical:r_1"]);
    expect(studied.has("word:w_1")).toBe(true);
    expect(studied.has("pinyin-syllable:p_1")).toBe(false);
  });

  it("filters the studied set by skillDimension and masteredOnly", () => {
    const rows = [
      {
        itemType: "word",
        itemId: "w_mastered",
        skillDimension: "audio_spoken",
        stabilityDays: 21,
        productionSuccessCount: 3,
        productionSessionCount: 2,
        studyCount: 5,
      },
      {
        itemType: "word",
        itemId: "w_learning",
        skillDimension: "audio_spoken",
        stabilityDays: 20.99,
        productionSuccessCount: 3,
        productionSessionCount: 2,
        studyCount: 5,
      },
      {
        itemType: "word",
        itemId: "w_reading",
        skillDimension: "digital_recognition",
        studyCount: 5,
      },
      {
        itemType: "word",
        itemId: "w_unstudied",
        skillDimension: "audio_spoken",
        stabilityDays: 21,
        productionSuccessCount: 3,
        productionSessionCount: 2,
        studyCount: 0,
      },
    ];

    expect([...getStudiedSet(rows, { skillDimension: "audio_spoken" })]).toEqual([
      "word:w_mastered",
      "word:w_learning",
    ]);
    expect([...getStudiedSet(rows, { masteredOnly: true })]).toEqual(["word:w_mastered"]);
    expect([
      ...getStudiedSet(rows, { skillDimension: "digital_recognition", masteredOnly: true }),
    ]).toEqual([]);
    expect([...getStudiedSet([])]).toEqual([]);
    expect([...getStudiedSet(rows)]).toEqual([
      "word:w_mastered",
      "word:w_learning",
      "word:w_reading",
    ]);
  });

  it("re-exports the mastery contract from the @mandarin/shared-constants barrel", () => {
    expect(barrel.MASTERY_THRESHOLDS).toBe(MASTERY_THRESHOLDS);
    expect(barrel.isMastered).toBe(isMastered);
    expect(barrel.getStudiedSet).toBe(getStudiedSet);
  });

  it("index.d.ts declares the mastery contract (declaration parity)", () => {
    expect(DTS_SOURCE).toContain("export declare const MASTERY_THRESHOLDS");
    expect(DTS_SOURCE).toContain("export interface MasteryEvidence");
    expect(DTS_SOURCE).toContain(
      "export declare function isMastered(evidence: MasteryEvidence | null | undefined): boolean;",
    );
    expect(DTS_SOURCE).toContain("export interface StudiedRow");
    expect(DTS_SOURCE).toContain("export declare function getStudiedSet(");
  });
});
