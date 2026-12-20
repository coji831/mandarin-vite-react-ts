/**
 * @file apps/backend/src/modules/bridge/services/__tests__/carryoverCalculator.test.ts
 * @description Epic 41 / Story 41-2: carryover calculator.
 *   - audio carry: mastered `audio_spoken` rows inside the HSK 1-2 overlap only;
 *   - recognition carry: `digital_recognition` rows with `studyCount > 0`;
 *   - residual by tier, empty state, zero counts;
 *   - AC2 property test: over generated learners, the summary equals the counts recomputed
 *     from the same state by an independent loop.
 * The property generator is seeded (mulberry32), so every run sees the same learners.
 */
import { describe, it, expect } from "vitest";
import {
  computeCarryover,
  type CarryoverInput,
  type CarryoverRow,
  type CarryoverUniverse,
} from "../carryoverCalculator.js";

const EMPTY_UNIVERSE: CarryoverUniverse = {
  tier_1_recognition: new Set(),
  tier_2_handwriting: new Set(),
  tier_3_grammar: new Set(),
  tier_4_unseen_hsk: new Set(),
};

function masteredAudio(itemId: string): CarryoverRow {
  return {
    itemType: "vocabulary",
    itemId,
    skillDimension: "audio_spoken",
    studyCount: 4,
    stabilityDays: 21,
    productionSuccessCount: 3,
    productionSessionCount: 2,
  };
}

function recognition(itemId: string, studyCount: number): CarryoverRow {
  return {
    itemType: "vocabulary",
    itemId,
    skillDimension: "digital_recognition",
    studyCount,
    stabilityDays: 0,
    productionSuccessCount: 0,
    productionSessionCount: 0,
  };
}

describe("computeCarryover (Story 41-2)", () => {
  it("returns zeros and zero residuals for an empty learner", () => {
    const summary = computeCarryover({
      rows: [],
      hsk12Keys: new Set(),
      universe: EMPTY_UNIVERSE,
    });
    expect(summary).toEqual({
      carriedAudioCount: 0,
      carriedRecognitionCount: 0,
      residualByTier: {
        tier_1_recognition: 0,
        tier_2_handwriting: 0,
        tier_3_grammar: 0,
        tier_4_unseen_hsk: 0,
      },
    });
  });

  it("counts only mastered audio_spoken rows inside the HSK 1-2 overlap", () => {
    const rows: CarryoverRow[] = [
      masteredAudio("好"),
      masteredAudio("谢谢"),
      masteredAudio("outside"),
      { ...masteredAudio("好"), stabilityDays: 20 },
      { ...masteredAudio("谢谢"), productionSessionCount: 1 },
    ];
    const summary = computeCarryover({
      rows,
      hsk12Keys: new Set(["vocabulary:好", "vocabulary:谢谢"]),
      universe: EMPTY_UNIVERSE,
    });
    expect(summary.carriedAudioCount).toBe(2);
  });

  it("never counts digital_recognition rows as audio, even when mastery numbers pass", () => {
    const rows: CarryoverRow[] = [{ ...recognition("好", 9), stabilityDays: 365 }];
    const summary = computeCarryover({
      rows,
      hsk12Keys: new Set(["vocabulary:好"]),
      universe: EMPTY_UNIVERSE,
    });
    expect(summary.carriedAudioCount).toBe(0);
    expect(summary.carriedRecognitionCount).toBe(1);
  });

  it("counts digital_recognition rows only when studyCount is above zero", () => {
    const rows: CarryoverRow[] = [recognition("好", 1), recognition("谢谢", 0)];
    const summary = computeCarryover({
      rows,
      hsk12Keys: new Set(),
      universe: EMPTY_UNIVERSE,
    });
    expect(summary.carriedRecognitionCount).toBe(1);
  });

  it("returns the residual per tier against the supplied universe", () => {
    const rows: CarryoverRow[] = [
      recognition("好", 1),
      { ...recognition("谢谢", 1), skillDimension: "handwriting" },
    ];
    const summary = computeCarryover({
      rows,
      hsk12Keys: new Set(),
      universe: {
        tier_1_recognition: new Set(["vocabulary:好", "vocabulary:谢谢", "vocabulary:你"]),
        tier_2_handwriting: new Set(["vocabulary:谢谢", "vocabulary:你"]),
        tier_3_grammar: new Set(["vocabulary:好"]),
        tier_4_unseen_hsk: new Set(["vocabulary:你", "vocabulary:吗"]),
      },
    });
    expect(summary.residualByTier).toEqual({
      tier_1_recognition: 2,
      tier_2_handwriting: 1,
      tier_3_grammar: 0,
      tier_4_unseen_hsk: 2,
    });
  });
});

/** Seeded PRNG (mulberry32) so the generated learners are reproducible. */
function makeRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const ITEM_POOL = Array.from({ length: 24 }, (_, index) => `item-${index}`);
const DIMENSIONS = ["audio_spoken", "digital_recognition", "handwriting"] as const;

function generateLearner(random: () => number): CarryoverInput {
  const rows: CarryoverRow[] = [];
  const seen = new Set<string>();

  for (const itemId of ITEM_POOL) {
    for (const dimension of DIMENSIONS) {
      if (random() < 0.5) continue;
      const itemType = random() < 0.8 ? "vocabulary" : "character";
      const key = `${itemType}:${itemId}:${dimension}`;
      if (seen.has(key)) continue;
      seen.add(key);
      rows.push({
        itemType,
        itemId,
        skillDimension: dimension,
        studyCount: Math.floor(random() * 4),
        stabilityDays: Math.floor(random() * 40),
        productionSuccessCount: Math.floor(random() * 5),
        productionSessionCount: Math.floor(random() * 4),
      });
    }
  }

  const subset = (probability: number): Set<string> =>
    new Set(
      rows.filter(() => random() < probability).map((row) => `${row.itemType}:${row.itemId}`),
    );

  const hsk12Keys = subset(0.6);
  return {
    rows,
    hsk12Keys,
    universe: {
      tier_1_recognition: subset(0.5),
      tier_2_handwriting: subset(0.4),
      tier_3_grammar: subset(0.3),
      tier_4_unseen_hsk: subset(0.3),
    },
  };
}

describe("computeCarryover property (AC2, Story 41-2)", () => {
  it("summary counts equal the counts recomputed from the same generated state", () => {
    const random = makeRandom(0x41_02);
    for (let learner = 0; learner < 200; learner += 1) {
      const input = generateLearner(random);
      const summary = computeCarryover(input);

      const expectedAudio = input.rows.filter(
        (row) =>
          row.skillDimension === "audio_spoken" &&
          (row.stabilityDays ?? 0) >= 21 &&
          (row.productionSuccessCount ?? 0) >= 3 &&
          (row.productionSessionCount ?? 0) >= 2 &&
          input.hsk12Keys.has(`${row.itemType}:${row.itemId}`),
      ).length;

      const recognitionKeys = new Set(
        input.rows
          .filter((row) => row.skillDimension === "digital_recognition" && row.studyCount > 0)
          .map((row) => `${row.itemType}:${row.itemId}`),
      );
      const handwritingKeys = new Set(
        input.rows
          .filter((row) => row.skillDimension === "handwriting" && row.studyCount > 0)
          .map((row) => `${row.itemType}:${row.itemId}`),
      );
      const anyKeys = new Set(
        input.rows
          .filter((row) => row.studyCount > 0)
          .map((row) => `${row.itemType}:${row.itemId}`),
      );
      const uncredited = (universe: ReadonlySet<string>, credited: ReadonlySet<string>) =>
        [...universe].filter((key) => !credited.has(key)).length;

      expect(summary.carriedAudioCount).toBe(expectedAudio);
      expect(summary.carriedRecognitionCount).toBe(recognitionKeys.size);
      expect(summary.residualByTier).toEqual({
        tier_1_recognition: uncredited(input.universe.tier_1_recognition, recognitionKeys),
        tier_2_handwriting: uncredited(input.universe.tier_2_handwriting, handwritingKeys),
        tier_3_grammar: uncredited(input.universe.tier_3_grammar, anyKeys),
        tier_4_unseen_hsk: uncredited(input.universe.tier_4_unseen_hsk, anyKeys),
      });
    }
  });
});
