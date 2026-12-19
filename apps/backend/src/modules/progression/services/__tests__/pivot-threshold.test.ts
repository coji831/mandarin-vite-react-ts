/**
 * @file apps/backend/src/modules/progression/services/__tests__/pivot-threshold.test.ts
 * @description Epic 40 / Story 40-1: pivot threshold guard and pivot predicate.
 *   - `PIVOT_MASTERED_SPOKEN_MIN` is inside [200, 300] (load-time guard);
 *   - boundary 199/200 and 299/300 on `fast_casual`;
 *   - null track and `standard_hsk` never pivot;
 *   - calendar independence across 120 simulated days;
 *   - mastered counting goes through the shared `isMastered` predicate.
 */
import { describe, it, expect, vi, afterEach } from "vitest";
import { isMastered } from "@mandarin/shared-constants";
import {
  GATE_THRESHOLDS,
  PIVOT_MASTERED_SPOKEN_BAND,
  assertPivotMasteredSpokenThreshold,
} from "../../../../config/gate-thresholds.js";
import { countMasteredSpoken, isPivotReached, type SpokenMasteryRow } from "../pivotPredicate.js";

afterEach(() => {
  vi.useRealTimers();
});

const MASTERED_ROW: SpokenMasteryRow = {
  skillDimension: "audio_spoken",
  stabilityDays: 21,
  productionSuccessCount: 3,
  productionSessionCount: 2,
};

describe("PIVOT_MASTERED_SPOKEN_MIN load-time guard (Story 40-1)", () => {
  it("records the threshold at 300 inside the [200, 300] band", () => {
    expect(GATE_THRESHOLDS.PIVOT_MASTERED_SPOKEN_MIN).toBe(300);
    expect(PIVOT_MASTERED_SPOKEN_BAND).toEqual({ min: 200, max: 300 });
  });

  it("accepts both band ends and rejects values outside the band", () => {
    expect(assertPivotMasteredSpokenThreshold(200)).toBe(200);
    expect(assertPivotMasteredSpokenThreshold(300)).toBe(300);
    expect(() => assertPivotMasteredSpokenThreshold(199)).toThrow(
      "Failed to load gate thresholds: PIVOT_MASTERED_SPOKEN_MIN must be an integer within [200, 300], got 199",
    );
    expect(() => assertPivotMasteredSpokenThreshold(301)).toThrow(/got 301/);
    expect(() => assertPivotMasteredSpokenThreshold(250.5)).toThrow(/got 250.5/);
  });
});

describe("isPivotReached boundaries (fast_casual)", () => {
  it("pivots at the band floor: not at 199, pivoted at 200 (threshold 200)", () => {
    expect(isPivotReached({ track: "fast_casual", masteredSpoken: 199 }, 200)).toBe(false);
    expect(isPivotReached({ track: "fast_casual", masteredSpoken: 200 }, 200)).toBe(true);
  });

  it("pivots at the band ceiling: not at 299, pivoted at 300 (threshold 300)", () => {
    expect(isPivotReached({ track: "fast_casual", masteredSpoken: 299 }, 300)).toBe(false);
    expect(isPivotReached({ track: "fast_casual", masteredSpoken: 300 }, 300)).toBe(true);
  });

  it("uses PIVOT_MASTERED_SPOKEN_MIN by default", () => {
    expect(isPivotReached({ track: "fast_casual", masteredSpoken: 299 })).toBe(false);
    expect(isPivotReached({ track: "fast_casual", masteredSpoken: 300 })).toBe(true);
  });

  it("pivots above the threshold", () => {
    expect(isPivotReached({ track: "fast_casual", masteredSpoken: 450 })).toBe(true);
  });

  it("treats zero mastered words as not pivoted", () => {
    expect(isPivotReached({ track: "fast_casual", masteredSpoken: 0 })).toBe(false);
  });
});

describe("isPivotReached track gating", () => {
  it("never pivots a null or undefined track, whatever the mastered count", () => {
    expect(isPivotReached({ track: null, masteredSpoken: 10_000 })).toBe(false);
    expect(isPivotReached({ track: undefined, masteredSpoken: 10_000 })).toBe(false);
  });

  it("never pivots Standard HSK, whatever the mastered count", () => {
    expect(isPivotReached({ track: "standard_hsk", masteredSpoken: 199 })).toBe(false);
    expect(isPivotReached({ track: "standard_hsk", masteredSpoken: 300 })).toBe(false);
    expect(isPivotReached({ track: "standard_hsk", masteredSpoken: 10_000 })).toBe(false);
  });
});

describe("isPivotReached calendar independence (AC: 120 simulated days)", () => {
  it("returns the same result for an unchanged learner state across 120 simulated days", () => {
    const state = { track: "fast_casual" as const, masteredSpoken: 300 };
    const start = new Date("2026-01-01T00:00:00.000Z").getTime();
    const results = new Set<boolean>();

    for (let day = 0; day < 120; day += 1) {
      vi.useFakeTimers();
      vi.setSystemTime(start + day * 24 * 60 * 60 * 1000);
      results.add(isPivotReached(state));
      vi.useRealTimers();
    }

    expect([...results]).toEqual([true]);
  });
});

describe("countMasteredSpoken (uses shared isMastered)", () => {
  it("counts only mastered audio_spoken rows, delegating to isMastered", () => {
    const rows: SpokenMasteryRow[] = [
      MASTERED_ROW,
      { ...MASTERED_ROW, stabilityDays: 20 },
      { ...MASTERED_ROW, skillDimension: "digital_recognition" },
      { ...MASTERED_ROW, productionSessionCount: 1 },
      { ...MASTERED_ROW, stabilityDays: 30, productionSuccessCount: 9, productionSessionCount: 4 },
    ];

    expect(countMasteredSpoken(rows)).toBe(rows.filter((row) => isMastered(row)).length);
    expect(countMasteredSpoken(rows)).toBe(2);
  });

  it("returns zero for an empty learner", () => {
    expect(countMasteredSpoken([])).toBe(0);
  });
});
