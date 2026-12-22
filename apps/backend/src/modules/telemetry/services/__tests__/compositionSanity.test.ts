/**
 * @file apps/backend/src/modules/telemetry/services/__tests__/compositionSanity.test.ts
 * @description Unit tests for the Epic 47 / Story 47-7 composition sanity metrics. The fixtures are
 * plain composed-queue counts; the functions read no clock and no I/O.
 */
import { describe, it, expect } from "vitest";
import { FAST_CASUAL_BAND_BOUNDS, STUDY_BAND_BOUNDS } from "@mandarin/shared-constants";
import {
  COMPOSITION_EMPTY_VALUE,
  computeCompositionSanity,
  type ComposedQueueFixture,
} from "../compositionSanity";

/** Fast Casual composed queue fixture: spoken and recognition only, no writing. */
function fastCasualQueue(label: string, listening: number, reading: number): ComposedQueueFixture {
  return {
    label,
    itemsBySkillMode: { listening_speaking: listening, reading_recognition: reading, writing: 0 },
  };
}

describe("computeCompositionSanity (Epic 47 / Story 47-7)", () => {
  describe("served mix against the Fast Casual 80/20/0 band", () => {
    it("reports an 80/20/0 served mix as in band", () => {
      const result = computeCompositionSanity(
        [fastCasualQueue("q1", 8, 2), fastCasualQueue("q2", 8, 2)],
        FAST_CASUAL_BAND_BOUNDS,
      );

      expect(result.insufficient).toBe(false);
      expect(result.totalItems).toBe(20);
      expect(result.outOfBand).toEqual([]);
      const listening = result.bands.find((band) => band.skillMode === "listening_speaking");
      expect(listening).toMatchObject({ count: 16, share: 0.8, inBounds: true });
      const reading = result.bands.find((band) => band.skillMode === "reading_recognition");
      expect(reading).toMatchObject({ count: 4, share: 0.2, inBounds: true });
    });

    it("treats the band edges as inside (75 and 25 percent)", () => {
      const result = computeCompositionSanity(
        [fastCasualQueue("edge", 15, 5)],
        FAST_CASUAL_BAND_BOUNDS,
      );

      expect(result.outOfBand).toEqual([]);
      expect(result.bands.every((band) => band.inBounds)).toBe(true);
    });

    it("reports a 60/40 mix as out of band in both spoken and recognition", () => {
      const result = computeCompositionSanity(
        [fastCasualQueue("skewed", 6, 4)],
        FAST_CASUAL_BAND_BOUNDS,
      );

      expect(result.outOfBand).toEqual(["listening_speaking", "reading_recognition"]);
    });

    it("reports a writing item in the Fast Casual band pinned to 0 as out of band", () => {
      const result = computeCompositionSanity(
        [
          {
            label: "leaked-writing",
            itemsBySkillMode: { listening_speaking: 8, reading_recognition: 2, writing: 1 },
          },
        ],
        FAST_CASUAL_BAND_BOUNDS,
      );

      expect(result.outOfBand).toContain("writing");
      expect(result.bands.find((band) => band.skillMode === "writing")).toMatchObject({
        count: 1,
        inBounds: false,
      });
    });

    it("reports a spoken-only queue as out of band in both spoken and recognition", () => {
      const result = computeCompositionSanity(
        [fastCasualQueue("spoken-only", 10, 0)],
        FAST_CASUAL_BAND_BOUNDS,
      );

      expect(result.outOfBand).toEqual(["listening_speaking", "reading_recognition"]);
    });
  });

  describe("served mix against the standard_hsk bands", () => {
    it("reports a 45/42.5/12.5-shaped mix as in band", () => {
      const result = computeCompositionSanity(
        [
          {
            label: "standard",
            itemsBySkillMode: { listening_speaking: 40, reading_recognition: 38, writing: 12 },
          },
        ],
        STUDY_BAND_BOUNDS,
      );

      expect(result.outOfBand).toEqual([]);
      expect(result.totalItems).toBe(90);
    });
  });

  describe("aggregation across queues", () => {
    it("sums counts over every queue before comparing the mix", () => {
      // Each queue alone is out of band; the served mix over both is 80/20.
      const result = computeCompositionSanity(
        [fastCasualQueue("spoken-heavy", 10, 0), fastCasualQueue("recognition-heavy", 6, 4)],
        FAST_CASUAL_BAND_BOUNDS,
      );

      expect(result.totalItems).toBe(20);
      expect(result.outOfBand).toEqual([]);
    });

    it("treats a missing skill mode as 0 items", () => {
      const result = computeCompositionSanity(
        [
          {
            label: "partial",
            itemsBySkillMode: { listening_speaking: 16, reading_recognition: 4 },
          },
        ],
        FAST_CASUAL_BAND_BOUNDS,
      );

      expect(result.outOfBand).toEqual([]);
      expect(result.bands.find((band) => band.skillMode === "writing")?.count).toBe(0);
    });

    it("ignores non-positive and non-finite counts", () => {
      const result = computeCompositionSanity(
        [
          {
            label: "noisy",
            itemsBySkillMode: {
              listening_speaking: 16,
              reading_recognition: 4,
              writing: Number.NaN,
            },
          },
        ],
        FAST_CASUAL_BAND_BOUNDS,
      );

      expect(result.totalItems).toBe(20);
      expect(result.outOfBand).toEqual([]);
    });
  });

  describe("empty input", () => {
    it("returns 0 with insufficient true and no out-of-band report for no queues", () => {
      const result = computeCompositionSanity([], FAST_CASUAL_BAND_BOUNDS);

      expect(result.insufficient).toBe(true);
      expect(result.totalItems).toBe(COMPOSITION_EMPTY_VALUE);
      expect(result.outOfBand).toEqual([]);
      expect(result.bands.every((band) => band.count === 0 && band.share === 0)).toBe(true);
      expect(result.bands.some((band) => band.inBounds)).toBe(false);
    });

    it("treats queues with zero served items as insufficient, not as out of band", () => {
      const result = computeCompositionSanity(
        [{ label: "empty", itemsBySkillMode: {} }],
        FAST_CASUAL_BAND_BOUNDS,
      );

      expect(result.insufficient).toBe(true);
      expect(result.totalItems).toBe(0);
      expect(result.outOfBand).toEqual([]);
    });
  });
});
