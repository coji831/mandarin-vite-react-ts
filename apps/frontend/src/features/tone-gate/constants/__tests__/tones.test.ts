// @vitest-environment node
/**
 * @file constants/__tests__/tones.test.ts
 * @description Unit tests for the tone-gate reference content and target
 * contour builder (Epic 31 Story 31-8).
 */
import { describe, expect, it } from "vitest";
import { PINYIN_FINALS, PINYIN_INITIALS, TONE_REFERENCES, drillTargetContour } from "../tones";
import { TONE_GATE_STEP_COUNT, TONE_GATE_STEPS, toneGateStepEyebrow } from "../copy";

describe("tone-gate reference content", () => {
  it("lists the four tones plus the neutral tone", () => {
    expect(TONE_REFERENCES.map((tone) => tone.tone)).toEqual([1, 2, 3, 4, 5]);
    expect(TONE_REFERENCES[4].label).toBe("Neutral tone");
  });

  it("lists standard initials and finals without duplicates", () => {
    expect(PINYIN_INITIALS).toContain("zh");
    expect(PINYIN_FINALS).toContain("ü");
    expect(new Set(PINYIN_INITIALS).size).toBe(PINYIN_INITIALS.length);
    expect(new Set(PINYIN_FINALS).size).toBe(PINYIN_FINALS.length);
  });
});

describe("drillTargetContour", () => {
  it("places the first syllable in [0, 0.5] and the second in [0.5, 1]", () => {
    const contour = drillTargetContour(1, 4);
    expect(contour[0]).toEqual({ t: 0, level: 5 });
    expect(contour[1]).toEqual({ t: 0.5, level: 5 });
    expect(contour[contour.length - 1]).toEqual({ t: 1, level: 1 });
    expect(contour.every((point) => point.t >= 0 && point.t <= 1)).toBe(true);
    expect(contour.every((point) => point.level >= 0 && point.level <= 5)).toBe(true);
  });

  it("falls back to the neutral shape for an unknown tone number", () => {
    expect(drillTargetContour(5, 9)).toEqual(drillTargetContour(5, 5));
  });
});

describe("tone-gate step copy", () => {
  it("has four steps and a Step N of 4 eyebrow", () => {
    expect(TONE_GATE_STEPS).toHaveLength(TONE_GATE_STEP_COUNT);
    expect(toneGateStepEyebrow(1)).toBe("Step 1 of 4");
    expect(toneGateStepEyebrow(4)).toBe("Step 4 of 4");
  });
});
