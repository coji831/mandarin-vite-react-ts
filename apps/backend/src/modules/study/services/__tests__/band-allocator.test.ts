/**
 * @file apps/backend/src/modules/study/services/__tests__/band-allocator.test.ts
 * @description Unit tests for the study band allocator (Epic 35 / Story 35-5):
 *   midpoint anchors with largest-remainder rounding, the integer band
 *   invariant, spill order, degraded semantics and the AC5 rebalance.
 */
import { describe, it, expect } from "vitest";
import { STUDY_BAND_BOUNDS, STUDY_SKILL_MODES } from "@mandarin/shared-constants";
import {
  FAST_CASUAL_BAND_PROFILE,
  FAST_CASUAL_POST_PIVOT_BAND_PROFILE,
  allocateBands,
  anchorTargets,
  isBandCountInBounds,
  STUDY_BAND_ORDER,
} from "../band-allocator.js";

const LS = STUDY_SKILL_MODES.LISTENING_SPEAKING;
const RR = STUDY_SKILL_MODES.READING_RECOGNITION;
const WR = STUDY_SKILL_MODES.WRITING;

const ABUNDANT = { [LS]: 500, [RR]: 500, [WR]: 500 };

describe("anchorTargets — midpoint anchors + largest remainder", () => {
  it("pins the midpoint anchor allocations for representative limits", () => {
    expect(anchorTargets(10)).toEqual({ [LS]: 5, [RR]: 4, [WR]: 1 });
    expect(anchorTargets(20)).toEqual({ [LS]: 9, [RR]: 9, [WR]: 2 });
    expect(anchorTargets(21)).toEqual({ [LS]: 9, [RR]: 9, [WR]: 3 });
    expect(anchorTargets(30)).toEqual({ [LS]: 13, [RR]: 13, [WR]: 4 });
    expect(anchorTargets(50)).toEqual({ [LS]: 23, [RR]: 21, [WR]: 6 });
  });

  it("always sums exactly to the requested limit for 10..50", () => {
    for (let limit = 10; limit <= 50; limit += 1) {
      const targets = anchorTargets(limit);
      const sum = STUDY_BAND_ORDER.reduce((total, mode) => total + targets[mode], 0);
      expect(sum, `limit ${limit}`).toBe(limit);
    }
  });
});

describe("isBandCountInBounds — integer comparison", () => {
  it("matches the shared inclusive bounds at exact integer boundaries", () => {
    const n = 20;
    expect(isBandCountInBounds(LS, 8, n)).toBe(true); // 40 %
    expect(isBandCountInBounds(LS, 10, n)).toBe(true); // 50 %
    expect(isBandCountInBounds(LS, 7, n)).toBe(false);
    expect(isBandCountInBounds(LS, 11, n)).toBe(false);

    expect(isBandCountInBounds(RR, 8, n)).toBe(true); // 40 %
    expect(isBandCountInBounds(RR, 9, n)).toBe(true); // 45 %
    expect(isBandCountInBounds(RR, 10, n)).toBe(false);
    expect(isBandCountInBounds(RR, 7, n)).toBe(false);

    expect(isBandCountInBounds(WR, 2, n)).toBe(true); // 10 %
    expect(isBandCountInBounds(WR, 3, n)).toBe(true); // 15 %
    expect(isBandCountInBounds(WR, 1, n)).toBe(false);
    expect(isBandCountInBounds(WR, 4, n)).toBe(false);
  });

  it("is always false for an empty queue", () => {
    for (const mode of STUDY_BAND_ORDER) {
      expect(isBandCountInBounds(mode, 0, 0)).toBe(false);
    }
  });
});

describe("allocateBands — abundant pools", () => {
  it("allocates the anchored shares and marks the queue non-degraded", () => {
    const allocation = allocateBands(20, ABUNDANT);

    expect(allocation.counts).toEqual({ [LS]: 9, [RR]: 9, [WR]: 2 });
    expect(allocation.total).toBe(20);
    expect(allocation.degraded).toBe(false);
    expect(allocation.bands).toHaveLength(3);
    expect(allocation.bands.map((band) => band.skillMode)).toEqual([LS, RR, WR]);
    expect(allocation.bands.every((band) => band.inBounds)).toBe(true);
    expect(allocation.bands.find((band) => band.skillMode === LS)?.ratio).toBeCloseTo(0.45);
    expect(allocation.bands.find((band) => band.skillMode === RR)?.ratio).toBeCloseTo(0.45);
    expect(allocation.bands.find((band) => band.skillMode === WR)?.ratio).toBeCloseTo(0.1);
  });

  it("keeps every non-degraded union inside the shared integer bounds for 10..50", () => {
    const infeasibleSizes = new Set([11, 12, 13]);

    for (let limit = 10; limit <= 50; limit += 1) {
      const allocation = allocateBands(limit, ABUNDANT);
      if (allocation.degraded) {
        expect(infeasibleSizes.has(limit), `unexpected degraded limit ${limit}`).toBe(true);
        expect(allocation.bands.some((band) => !band.inBounds)).toBe(true);
        continue;
      }

      expect(infeasibleSizes.has(limit), `limit ${limit} must degrade`).toBe(false);
      const total = allocation.bands.reduce((sum, band) => sum + band.count, 0);
      expect(total).toBe(limit);
      for (const band of allocation.bands) {
        expect(band.inBounds, `limit ${limit} ${band.skillMode}`).toBe(true);
        const bounds = STUDY_BAND_BOUNDS[band.skillMode];
        const minPct = Math.round(bounds.min * 100);
        const maxPct = Math.round(bounds.max * 100);
        expect(band.count * 100).toBeGreaterThanOrEqual(minPct * total);
        expect(band.count * 100).toBeLessThanOrEqual(maxPct * total);
      }
    }
  });

  it("flags rounding-infeasible sizes 11–13 degraded instead of silently breaking bounds", () => {
    for (const limit of [11, 12, 13]) {
      const allocation = allocateBands(limit, ABUNDANT);
      expect(allocation.degraded, `limit ${limit}`).toBe(true);
      expect(allocation.bands.some((band) => !band.inBounds)).toBe(true);
      expect(allocation.total).toBe(limit);
    }
  });
});

describe("allocateBands — spill and degraded semantics", () => {
  it("spills a short listening band into the reading band (band order)", () => {
    const allocation = allocateBands(20, { [LS]: 3, [RR]: 100, [WR]: 100 });

    expect(allocation.counts).toEqual({ [LS]: 3, [RR]: 15, [WR]: 2 });
    expect(allocation.total).toBe(20);
    expect(allocation.degraded).toBe(true);

    const lsBand = allocation.bands.find((band) => band.skillMode === LS);
    const rrBand = allocation.bands.find((band) => band.skillMode === RR);
    const wrBand = allocation.bands.find((band) => band.skillMode === WR);
    expect(lsBand?.inBounds).toBe(false); // partial band reported false
    expect(rrBand?.inBounds).toBe(false); // 75 % recognition is out of bounds
    expect(wrBand?.inBounds).toBe(true); // 10 % stays in bounds
  });

  it("spills a short reading band into listening first (band order)", () => {
    const allocation = allocateBands(20, { [LS]: 100, [RR]: 2, [WR]: 100 });

    // Targets 9/9/2; reading short by 7; spill fills listening first: 9 + 7 = 16.
    expect(allocation.counts).toEqual({ [LS]: 16, [RR]: 2, [WR]: 2 });
    expect(allocation.degraded).toBe(true);
    expect(allocation.bands.find((band) => band.skillMode === RR)?.inBounds).toBe(false);
  });

  it("spills a short writing band into listening first (band order)", () => {
    const allocation = allocateBands(20, { [LS]: 100, [RR]: 100, [WR]: 0 });

    // Targets 9/9/2; writing short by 2; spill fills listening: 9 + 2 = 11.
    expect(allocation.counts).toEqual({ [LS]: 11, [RR]: 9, [WR]: 0 });
    expect(allocation.degraded).toBe(true);
    expect(allocation.bands.find((band) => band.skillMode === WR)?.inBounds).toBe(false);
    expect(allocation.bands.find((band) => band.skillMode === WR)?.count).toBe(0);
  });

  it("never fills more than the limit when the total pool is short", () => {
    const allocation = allocateBands(20, { [LS]: 3, [RR]: 2, [WR]: 1 });

    expect(allocation.counts).toEqual({ [LS]: 3, [RR]: 2, [WR]: 1 });
    expect(allocation.total).toBe(6);
    expect(allocation.degraded).toBe(true);
    expect(allocation.bands.every((band) => !band.inBounds)).toBe(true);
  });

  it("degrades cleanly for empty pools without throwing", () => {
    const allocation = allocateBands(20, { [LS]: 0, [RR]: 0, [WR]: 0 });

    expect(allocation.counts).toEqual({ [LS]: 0, [RR]: 0, [WR]: 0 });
    expect(allocation.total).toBe(0);
    expect(allocation.degraded).toBe(true);
    for (const band of allocation.bands) {
      expect(band.count).toBe(0);
      expect(band.ratio).toBe(0);
      expect(band.inBounds).toBe(false);
    }
  });
});

describe("AC5 — allocation is the anti-passive-grind rebalancer", () => {
  it("never returns a 100 % recognition queue when listening/speaking and writing candidates exist", () => {
    const allocation = allocateBands(20, { [LS]: 50, [RR]: 500, [WR]: 50 });

    expect(allocation.counts[LS]).toBe(9);
    expect(allocation.counts[WR]).toBe(2);
    expect(allocation.counts[RR]).toBe(9);
    expect(allocation.counts[RR]).toBeLessThan(allocation.total);
    expect(allocation.counts[LS] * 100).toBeGreaterThanOrEqual(
      Math.round(STUDY_BAND_BOUNDS[LS].min * 100) * allocation.total,
    );
    expect(allocation.counts[WR] * 100).toBeGreaterThanOrEqual(
      Math.round(STUDY_BAND_BOUNDS[WR].min * 100) * allocation.total,
    );
  });
});

describe("allocateBands — fast_casual profile (Story 38-2)", () => {
  it("allocates 80/20/0 and never seats writing even when writing is available", () => {
    const allocation = allocateBands(
      20,
      { listening_speaking: 40, reading_recognition: 40, writing: 0 },
      FAST_CASUAL_BAND_PROFILE,
    );
    expect(allocation.counts).toEqual({
      listening_speaking: 16,
      reading_recognition: 4,
      writing: 0,
    });
    expect(allocation.degraded).toBe(false);
  });

  it("spills a short listening pool into reading, not writing", () => {
    const allocation = allocateBands(
      20,
      { listening_speaking: 2, reading_recognition: 40, writing: 0 },
      FAST_CASUAL_BAND_PROFILE,
    );
    expect(allocation.counts.writing).toBe(0);
    expect(allocation.counts.listening_speaking).toBe(2);
    expect(allocation.degraded).toBe(true);
  });
});

describe("allocateBands — post-pivot fast_casual profile (Story 40-2)", () => {
  it("allocates into the 65-70 / 30-35 / 0 bands at limit 20 (14 / 6 / 0)", () => {
    const allocation = allocateBands(20, ABUNDANT, FAST_CASUAL_POST_PIVOT_BAND_PROFILE);

    expect(allocation.counts).toEqual({ [LS]: 14, [RR]: 6, [WR]: 0 });
    expect(allocation.degraded).toBe(false);
    expect(allocation.bands.find((band) => band.skillMode === LS)?.inBounds).toBe(true);
    expect(allocation.bands.find((band) => band.skillMode === RR)?.inBounds).toBe(true);
  });

  it("allocates into the 65-70 / 30-35 / 0 bands at limit 30 (20 / 10 / 0)", () => {
    const allocation = allocateBands(30, ABUNDANT, FAST_CASUAL_POST_PIVOT_BAND_PROFILE);

    expect(allocation.counts).toEqual({ [LS]: 20, [RR]: 10, [WR]: 0 });
    expect(allocation.degraded).toBe(false);
  });

  it("never seats writing even when writing is available", () => {
    const allocation = allocateBands(
      20,
      { [LS]: 40, [RR]: 40, [WR]: 40 },
      FAST_CASUAL_POST_PIVOT_BAND_PROFILE,
    );

    expect(allocation.counts[WR]).toBe(0);
  });

  it("keeps the pre-pivot 80/20/0 profile unchanged", () => {
    const allocation = allocateBands(20, ABUNDANT, FAST_CASUAL_BAND_PROFILE);

    expect(allocation.counts).toEqual({ [LS]: 16, [RR]: 4, [WR]: 0 });
  });
});
