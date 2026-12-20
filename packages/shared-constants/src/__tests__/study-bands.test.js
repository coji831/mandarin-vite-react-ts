/**
 * Epic 35 / Story 35-1 — study band contract.
 * Pins the closed skill-mode set, the three band bounds (0.40–0.50 /
 * 0.40–0.45 / 0.10–0.15), frozen constants, barrel re-export identity and
 * .d.ts parity.
 */
import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as barrel from "../index.js";
import {
  STUDY_SKILL_MODES,
  STUDY_SKILL_MODE_VALUES,
  STUDY_BAND_BOUNDS,
  FAST_CASUAL_BAND_BOUNDS,
  FAST_CASUAL_POST_PIVOT_BAND_BOUNDS,
  FAST_CASUAL_RESPONSE_WINDOW_MS,
} from "../study.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DTS_SOURCE = fs.readFileSync(path.resolve(__dirname, "../index.d.ts"), "utf-8");

describe("study band contract (Epic 35 / Story 35-1)", () => {
  it("declares exactly the three skill modes, in order", () => {
    expect(STUDY_SKILL_MODE_VALUES).toEqual([
      "listening_speaking",
      "reading_recognition",
      "writing",
    ]);
    expect(STUDY_SKILL_MODES.LISTENING_SPEAKING).toBe("listening_speaking");
    expect(STUDY_SKILL_MODES.READING_RECOGNITION).toBe("reading_recognition");
    expect(STUDY_SKILL_MODES.WRITING).toBe("writing");
  });

  it("declares the locked band bounds", () => {
    expect(STUDY_BAND_BOUNDS).toEqual({
      listening_speaking: { min: 0.4, max: 0.5 },
      reading_recognition: { min: 0.4, max: 0.45 },
      writing: { min: 0.1, max: 0.15 },
    });
    expect(Object.keys(STUDY_BAND_BOUNDS)).toEqual(STUDY_SKILL_MODE_VALUES);
  });

  it("freezes the modes and every band bound object", () => {
    expect(Object.isFrozen(STUDY_SKILL_MODES)).toBe(true);
    expect(Object.isFrozen(STUDY_SKILL_MODE_VALUES)).toBe(true);
    expect(Object.isFrozen(STUDY_BAND_BOUNDS)).toBe(true);
    for (const mode of STUDY_SKILL_MODE_VALUES) {
      expect(Object.isFrozen(STUDY_BAND_BOUNDS[mode])).toBe(true);
    }
  });

  it("re-exports the study band contract from the @mandarin/shared-constants barrel", () => {
    expect(barrel.STUDY_SKILL_MODES).toBe(STUDY_SKILL_MODES);
    expect(barrel.STUDY_SKILL_MODE_VALUES).toBe(STUDY_SKILL_MODE_VALUES);
    expect(barrel.STUDY_BAND_BOUNDS).toBe(STUDY_BAND_BOUNDS);
  });

  it("index.d.ts declares the study band contract (declaration parity)", () => {
    expect(DTS_SOURCE).toContain("export declare const STUDY_SKILL_MODES");
    expect(DTS_SOURCE).toContain("export declare const STUDY_SKILL_MODE_VALUES");
    expect(DTS_SOURCE).toContain("export declare const STUDY_BAND_BOUNDS");
  });
});

describe("fast casual post-pivot band contract (Epic 40 / Story 40-2)", () => {
  it("declares the post-pivot bounds 65-70 / 30-35 / 0", () => {
    expect(FAST_CASUAL_POST_PIVOT_BAND_BOUNDS).toEqual({
      listening_speaking: { min: 0.65, max: 0.7 },
      reading_recognition: { min: 0.3, max: 0.35 },
      writing: { min: 0, max: 0 },
    });
    expect(Object.keys(FAST_CASUAL_POST_PIVOT_BAND_BOUNDS)).toEqual(STUDY_SKILL_MODE_VALUES);
  });

  it("leaves the pre-pivot fast casual bounds unchanged", () => {
    expect(FAST_CASUAL_BAND_BOUNDS.listening_speaking).toEqual({ min: 0.75, max: 0.85 });
    expect(FAST_CASUAL_BAND_BOUNDS.reading_recognition).toEqual({ min: 0.15, max: 0.25 });
  });

  it("freezes the post-pivot bounds, re-exports them from the barrel and declares them in index.d.ts", () => {
    expect(Object.isFrozen(FAST_CASUAL_POST_PIVOT_BAND_BOUNDS)).toBe(true);
    for (const mode of STUDY_SKILL_MODE_VALUES) {
      expect(Object.isFrozen(FAST_CASUAL_POST_PIVOT_BAND_BOUNDS[mode])).toBe(true);
    }
    expect(barrel.FAST_CASUAL_POST_PIVOT_BAND_BOUNDS).toBe(FAST_CASUAL_POST_PIVOT_BAND_BOUNDS);
    expect(DTS_SOURCE).toContain("export declare const FAST_CASUAL_POST_PIVOT_BAND_BOUNDS");
  });
});

describe("fast casual band contract (Epic 38 / Story 38-1)", () => {
  it("declares the locked fast casual bounds", () => {
    expect(FAST_CASUAL_BAND_BOUNDS).toEqual({
      listening_speaking: { min: 0.75, max: 0.85 },
      reading_recognition: { min: 0.15, max: 0.25 },
      writing: { min: 0, max: 0 },
    });
    expect(Object.keys(FAST_CASUAL_BAND_BOUNDS)).toEqual(STUDY_SKILL_MODE_VALUES);
  });

  it("lets the three bands sum to exactly 1", () => {
    const b = FAST_CASUAL_BAND_BOUNDS;
    const lo = b.listening_speaking.min + b.reading_recognition.min + b.writing.min;
    const hi = b.listening_speaking.max + b.reading_recognition.max + b.writing.max;
    expect(lo).toBeLessThanOrEqual(1);
    expect(hi).toBeGreaterThanOrEqual(1);
    // writing is exactly zero; the two remaining bands can complete to 1
    expect(b.listening_speaking.max + b.reading_recognition.min).toBeCloseTo(1, 10);
    expect(b.listening_speaking.min + b.reading_recognition.max).toBeCloseTo(1, 10);
  });

  it("sets the response window to 5000 ms", () => {
    expect(FAST_CASUAL_RESPONSE_WINDOW_MS).toBe(5000);
  });

  it("leaves the standard_hsk bounds untouched", () => {
    expect(STUDY_BAND_BOUNDS.listening_speaking).toEqual({ min: 0.4, max: 0.5 });
  });

  it("freezes the bounds, re-exports from the barrel and declares them in index.d.ts", () => {
    expect(Object.isFrozen(FAST_CASUAL_BAND_BOUNDS)).toBe(true);
    for (const mode of STUDY_SKILL_MODE_VALUES) {
      expect(Object.isFrozen(FAST_CASUAL_BAND_BOUNDS[mode])).toBe(true);
    }
    expect(barrel.FAST_CASUAL_BAND_BOUNDS).toBe(FAST_CASUAL_BAND_BOUNDS);
    expect(barrel.FAST_CASUAL_RESPONSE_WINDOW_MS).toBe(5000);
    expect(DTS_SOURCE).toContain("export declare const FAST_CASUAL_BAND_BOUNDS");
    expect(DTS_SOURCE).toContain("export declare const FAST_CASUAL_RESPONSE_WINDOW_MS");
  });
});
