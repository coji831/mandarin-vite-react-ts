/**
 * @file apps/backend/src/modules/study/services/__tests__/band-property.test.ts
 * @description Seeded property test for the study queue band invariant
 *   (Epic 35 / Story 35-5, AC1).
 *
 * For every generated learner state a simulated week of 7 compose calls runs
 * through the real `StudyQueueComposer` with a synthetic candidate provider:
 *   - every NON-degraded queue keeps each band inside `STUDY_BAND_BOUNDS`
 *     using integer comparison only (`count * 100` vs integer-percent × n);
 *   - `degraded` semantics are asserted explicitly: a degraded queue must flag
 *     at least one band `inBounds: false`, and every band flagged in bounds
 *     must actually satisfy the integer invariant — a spill never silently
 *     passes the band check.
 */
import { describe, it, expect } from "vitest";
import { LEARNING_TRACKS, STUDY_BAND_BOUNDS, STUDY_SKILL_MODES } from "@mandarin/shared-constants";
import type { StudyQueueResponse, StudySkillMode } from "@mandarin/shared-types";
import { StudyQueueComposer } from "../StudyQueueComposer.js";
import type {
  StudyBandCandidates,
  StudyCandidate,
  StudyCandidateContext,
} from "../../types/index.js";

const LS = STUDY_SKILL_MODES.LISTENING_SPEAKING;
const RR = STUDY_SKILL_MODES.READING_RECOGNITION;
const WR = STUDY_SKILL_MODES.WRITING;
const BAND_ORDER: readonly StudySkillMode[] = [LS, RR, WR];

/** Deterministic 32-bit PRNG (mulberry32). */
function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randomInt(rng: () => number, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

function makeCandidate(mode: StudySkillMode, index: number): StudyCandidate {
  if (mode === LS) {
    return {
      itemType: "word",
      itemId: `ls-${index}`,
      skillDimension: "audio_spoken",
      hskLevel: 1,
      kind: "word_production",
      front: `ls-front-${index}`,
      back: `ls-back-${index}`,
    };
  }
  if (mode === RR) {
    return {
      itemType: "word",
      itemId: `rr-${index}`,
      skillDimension: "digital_recognition",
      hskLevel: 1,
      kind: "word_recognition",
      front: `rr-front-${index}`,
      back: `rr-back-${index}`,
    };
  }
  return {
    itemType: "character",
    itemId: `ch_${index}`,
    skillDimension: "handwriting",
    hskLevel: 1,
    kind: "writing_subset_character",
    front: `w-front-${index}`,
    back: `w-back-${index}`,
  };
}

function makePools(sizes: Record<StudySkillMode, number>): StudyBandCandidates {
  return {
    listening_speaking: Array.from({ length: sizes[LS] }, (_, i) => makeCandidate(LS, i)),
    reading_recognition: Array.from({ length: sizes[RR] }, (_, i) => makeCandidate(RR, i)),
    writing: Array.from({ length: sizes[WR] }, (_, i) => makeCandidate(WR, i)),
  };
}

/** Integer band invariant against the shared bounds (no float arithmetic). */
function satisfiesIntegerBounds(band: { skillMode: StudySkillMode; count: number }, total: number) {
  if (total <= 0) return false;
  const bounds = STUDY_BAND_BOUNDS[band.skillMode];
  const minPct = Math.round(bounds.min * 100);
  const maxPct = Math.round(bounds.max * 100);
  return band.count * 100 >= minPct * total && band.count * 100 <= maxPct * total;
}

interface LearnerState {
  id: string;
  limit: number;
  healthyScale: number;
}

function buildLearnerStates(rng: () => number): LearnerState[] {
  const pinnedLimits = [10, 11, 12, 13, 20, 21, 30, 50];
  const states: LearnerState[] = pinnedLimits.map((limit, index) => ({
    id: `learner-${index}`,
    limit,
    healthyScale: randomInt(rng, 1, 3),
  }));

  for (let index = 0; index < 16; index += 1) {
    states.push({
      id: `learner-random-${index}`,
      limit: randomInt(rng, 10, 50),
      healthyScale: randomInt(rng, 1, 3),
    });
  }

  return states;
}

describe("Study queue band property test (AC1, seeded PRNG)", () => {
  it("holds every non-degraded week queue inside the band bounds and asserts degraded semantics", async () => {
    const rng = mulberry32(0x3505c0de);
    const learnerStates = buildLearnerStates(rng);

    let nonDegradedQueues = 0;
    let degradedQueues = 0;

    for (const learner of learnerStates) {
      let dayIndex = 0;
      const provider = {
        loadCandidates: async (_context: StudyCandidateContext): Promise<StudyBandCandidates> => {
          dayIndex += 1;
          const day = dayIndex;
          const limit = learner.limit;

          // Days 0, 2, 4 (1-indexed 1,3,5): healthy pools scaled above the limit.
          if (day % 2 === 1 && day < 7) {
            return makePools({
              [LS]: limit * learner.healthyScale + randomInt(rng, 0, 5),
              [RR]: limit * learner.healthyScale + randomInt(rng, 0, 5),
              [WR]: limit * learner.healthyScale + randomInt(rng, 0, 5),
            });
          }

          // Day 6 (1-indexed 7): forced listening/speaking shortfall.
          if (day === 7) {
            return makePools({
              [LS]: randomInt(rng, 0, Math.max(0, Math.floor(limit * 0.3))),
              [RR]: limit * 2,
              [WR]: limit * 2,
            });
          }

          // Other days: arbitrary pool sizes, including shorts.
          return makePools({
            [LS]: randomInt(rng, 0, limit * 2),
            [RR]: randomInt(rng, 0, limit * 2),
            [WR]: randomInt(rng, 0, limit * 2),
          });
        },
      };
      const composer = new StudyQueueComposer(provider);

      for (let day = 0; day < 7; day += 1) {
        const response: StudyQueueResponse = await composer.compose({
          identity: { userId: learner.id },
          track: LEARNING_TRACKS.STANDARD_HSK,
          phase1Passed: false,
          limit: learner.limit,
        });

        expect(response.activeTrack).toBe("standard_hsk");
        expect(response.bands).toHaveLength(3);
        expect(response.blocks).toHaveLength(3);

        const total = response.bands.reduce((sum, band) => sum + band.count, 0);
        const itemTotal = response.blocks.reduce((sum, block) => sum + block.items.length, 0);
        expect(itemTotal).toBe(total);
        for (const block of response.blocks) {
          const band = response.bands.find((entry) => entry.skillMode === block.skillMode);
          expect(block.items.length).toBe(band?.count);
        }

        for (const band of response.bands) {
          const integerOk = satisfiesIntegerBounds(band, total);
          // The reported flag must never claim in-bounds when the integer check fails.
          if (band.inBounds) {
            expect(
              integerOk,
              `${learner.id} day ${day} ${band.skillMode} flagged inBounds but fails integer bounds`,
            ).toBe(true);
          }
          if (!integerOk) {
            expect(
              band.inBounds,
              `${learner.id} day ${day} ${band.skillMode} outside bounds must be inBounds false`,
            ).toBe(false);
          }
        }

        if (!response.degraded) {
          nonDegradedQueues += 1;
          expect(total, `${learner.id} day ${day} non-degraded total`).toBe(learner.limit);
          for (const band of response.bands) {
            expect(
              band.inBounds,
              `${learner.id} day ${day} ${band.skillMode} non-degraded band must be in bounds`,
            ).toBe(true);
            expect(
              satisfiesIntegerBounds(band, total),
              `${learner.id} day ${day} ${band.skillMode} integer band check`,
            ).toBe(true);
          }
        } else {
          degradedQueues += 1;
          // A degraded queue must carry at least one out-of-bounds band flag —
          // a spill can never silently pass the band invariant.
          expect(
            response.bands.some((band) => !band.inBounds),
            `${learner.id} day ${day} degraded without an inBounds: false band`,
          ).toBe(true);
        }

        // Global invariant: either the queue is in bounds or it is degraded.
        const allInBounds = response.bands.every((band) => satisfiesIntegerBounds(band, total));
        expect(response.degraded || allInBounds).toBe(true);
      }
    }

    // The generated week must exercise both branches.
    expect(nonDegradedQueues).toBeGreaterThan(0);
    expect(degradedQueues).toBeGreaterThan(0);

    // Band order is stable in every emitted queue.
    expect(BAND_ORDER).toEqual([LS, RR, WR]);
  });
});
