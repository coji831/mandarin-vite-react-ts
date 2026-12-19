/**
 * @file __tests__/dailyPlanFixtures.ts
 * @description Shared fixtures for the dashboard daily-plan tests (Epic 35 /
 * Story 35-8). Shapes mirror the server `StudyQueueResponse` contract.
 */
import type {
  StudyQueueBand,
  StudyQueueItem,
  StudyQueueResponse,
  StudySkillMode,
} from "@mandarin/shared-types";
import type { PhaseGate } from "@mandarin/shared-types";

export function makePhaseGate(overrides: Partial<PhaseGate> = {}): PhaseGate {
  return {
    id: "pg-daily-plan",
    track: "standard_hsk",
    currentPhase: 2,
    phase1Passed: true,
    phase2Passed: false,
    phase3Passed: false,
    phase4Unlocked: false,
    qualificationScore: 85,
    placedPhase: null,
    phase1Retention: null,
    phase2Retention: null,
    phase3Retention: null,
    gateCriteria: null,
    createdAt: "2026-01-01T00:00:00Z",
    updatedAt: "2026-01-01T00:00:00Z",
    ...overrides,
  };
}

function makeItems(skillMode: StudySkillMode, count: number): StudyQueueItem[] {
  return Array.from({ length: count }, (_, index) => ({
    key: `word:fixture-${skillMode}-${index}`,
    itemType: skillMode === "writing" ? "character" : "word",
    itemId: `fixture-${skillMode}-${index}`,
    skillDimension:
      skillMode === "listening_speaking"
        ? "audio_spoken"
        : skillMode === "writing"
          ? "handwriting"
          : "digital_recognition",
    skillMode,
    kind:
      skillMode === "listening_speaking"
        ? "word_production"
        : skillMode === "writing"
          ? "writing_subset_character"
          : "word_recognition",
    hskLevel: 1,
    front: `fixture-front-${index}`,
    back: `fixture-back-${index}`,
  }));
}

const SKILL_WEIGHTS: StudyQueueResponse["skillWeights"] = {
  listening_speaking: { min: 0.4, max: 0.5 },
  reading_recognition: { min: 0.4, max: 0.45 },
  writing: { min: 0.1, max: 0.15 },
};

function band(
  skillMode: StudySkillMode,
  count: number,
  ratio: number,
  inBounds: boolean,
): StudyQueueBand {
  return { skillMode, count, ratio, inBounds };
}

/** Standard populated plan: 20 items, 45% / 45% / 10% (in bounds). */
export function makeStandardPlan(): StudyQueueResponse {
  return {
    activeTrack: "standard_hsk",
    skillWeights: SKILL_WEIGHTS,
    bands: [
      band("listening_speaking", 9, 0.45, true),
      band("reading_recognition", 9, 0.45, true),
      band("writing", 2, 0.1, true),
    ],
    blocks: [
      {
        skillMode: "listening_speaking",
        lane: "review",
        items: makeItems("listening_speaking", 9),
      },
      {
        skillMode: "reading_recognition",
        lane: "review",
        items: makeItems("reading_recognition", 9),
      },
      { skillMode: "writing", lane: "review", items: makeItems("writing", 2) },
    ],
    degraded: false,
  };
}

/**
 * Degraded server shortfall: writing pool empty; server bands report
 * 50% / 50% / 0% (never the 45/42.5/12.5 anchors).
 */
export function makeDegradedPlan(): StudyQueueResponse {
  return {
    activeTrack: "standard_hsk",
    skillWeights: SKILL_WEIGHTS,
    bands: [
      band("listening_speaking", 10, 0.5, true),
      band("reading_recognition", 10, 0.5, false),
      band("writing", 0, 0, false),
    ],
    blocks: [
      {
        skillMode: "listening_speaking",
        lane: "review",
        items: makeItems("listening_speaking", 10),
      },
      {
        skillMode: "reading_recognition",
        lane: "review",
        items: makeItems("reading_recognition", 10),
      },
      { skillMode: "writing", lane: "review", items: [] },
    ],
    degraded: true,
  };
}

/** Honest no-track response (`activeTrack: null`, empty bands/blocks). */
export function makeNoTrackPlan(): StudyQueueResponse {
  return {
    activeTrack: null,
    skillWeights: SKILL_WEIGHTS,
    bands: [],
    blocks: [],
    degraded: false,
  };
}

/**
 * `fast_casual` response (Epic 38): server bands 80 / 20 with no writing band
 * and no writing block. `withZeroWriting` adds the explicit 0% writing band.
 */
export function makeFastCasualPlan(
  options: { withZeroWriting?: boolean } = {},
): StudyQueueResponse {
  const bands = [
    band("listening_speaking", 16, 0.8, true),
    band("reading_recognition", 4, 0.2, true),
  ];
  if (options.withZeroWriting) bands.push(band("writing", 0, 0, true));
  return {
    activeTrack: "fast_casual",
    skillWeights: SKILL_WEIGHTS,
    bands,
    blocks: [
      {
        skillMode: "listening_speaking",
        lane: "review",
        items: makeItems("listening_speaking", 16),
      },
      {
        skillMode: "reading_recognition",
        lane: "review",
        items: makeItems("reading_recognition", 4),
      },
    ],
    degraded: false,
  };
}
