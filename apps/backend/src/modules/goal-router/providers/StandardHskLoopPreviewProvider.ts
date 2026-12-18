/**
 * @file apps/backend/src/modules/goal-router/providers/StandardHskLoopPreviewProvider.ts
 * @description Deterministic `standard_hsk` loop preview provider (Epic 35 /
 * Story 35-13, D3).
 *
 * Returns the preview the goal-router wizard shows for the `standard_hsk`
 * loop. It is a pure module constant: no randomness, no clock, no learner
 * state and no database reads. The band composition mirrors
 * `STUDY_BAND_BOUNDS` / `STUDY_SKILL_MODES` from `@mandarin/shared-constants`
 * (the same bounds the study queue reports in `skillWeights`), and the sample
 * items are 5 fixed HSK 1–2 rows spanning the three bands, including one
 * chunk frame and one writing-subset character (`ch_23398` "学", flagged
 * `isHskHandwritingSubset` in the phase-2 seed).
 *
 * The chunk-frame sample is a local constant rather than an import from
 * `modules/study` — module boundaries forbid cross-module internals.
 */
import {
  LEARNING_TRACKS,
  SKILL_DIMENSIONS,
  STUDY_BAND_BOUNDS,
  STUDY_SKILL_MODES,
} from "@mandarin/shared-constants";
import type {
  LoopPreview,
  LoopPreviewBand,
  LoopPreviewItem,
  LoopPreviewProvider,
  StudySkillMode,
} from "@mandarin/shared-types";

export const STANDARD_HSK_PREVIEW_TITLE = "Standard HSK Loop";
export const STANDARD_HSK_PREVIEW_SUMMARY =
  "A balanced daily loop across listening and speaking, reading recognition, and the HSK 1–2 writing subset.";

/** Band order for the preview composition (affects Chips order in the wizard). */
const COMPOSITION_ORDER: readonly StudySkillMode[] = Object.freeze([
  STUDY_SKILL_MODES.LISTENING_SPEAKING,
  STUDY_SKILL_MODES.READING_RECOGNITION,
  STUDY_SKILL_MODES.WRITING,
]);

/** Fixed sample rows — deterministic, HSK 1–2, spanning all three bands. */
const SAMPLE_ITEMS: readonly LoopPreviewItem[] = Object.freeze([
  Object.freeze({
    itemType: "chunk_frame",
    itemId: "chunk_001",
    front: "你好",
    back: "nǐ hǎo — hello",
    skillDimension: null,
    hskLevel: null,
  }),
  Object.freeze({
    itemType: "word",
    itemId: "w_00001",
    front: "爱",
    back: "ài — to love; to be fond of; to like",
    skillDimension: SKILL_DIMENSIONS.AUDIO_SPOKEN,
    hskLevel: 1,
  }),
  Object.freeze({
    itemType: "word",
    itemId: "w_00209",
    front: "老师",
    back: "lǎoshī — teacher",
    skillDimension: SKILL_DIMENSIONS.DIGITAL_RECOGNITION,
    hskLevel: 1,
  }),
  Object.freeze({
    itemType: "word",
    itemId: "w_00002",
    front: "爱好",
    back: "àihào — hobby; interest",
    skillDimension: SKILL_DIMENSIONS.DIGITAL_RECOGNITION,
    hskLevel: 1,
  }),
  Object.freeze({
    itemType: "character",
    itemId: "ch_23398",
    front: "学",
    back: "xué — learning, knowledge; to study",
    skillDimension: SKILL_DIMENSIONS.HANDWRITING,
    hskLevel: 1,
  }),
]);

/** Build the three composition bands from the shared band bounds. */
function buildComposition(): LoopPreviewBand[] {
  return COMPOSITION_ORDER.map((skillMode) => {
    const bounds = STUDY_BAND_BOUNDS[skillMode];
    return { skillMode, min: bounds.min, max: bounds.max };
  });
}

export class StandardHskLoopPreviewProvider implements LoopPreviewProvider {
  readonly track = LEARNING_TRACKS.STANDARD_HSK;

  /** Return a fresh copy of the deterministic `standard_hsk` preview. */
  async getPreview(): Promise<LoopPreview> {
    return {
      track: LEARNING_TRACKS.STANDARD_HSK,
      title: STANDARD_HSK_PREVIEW_TITLE,
      summary: STANDARD_HSK_PREVIEW_SUMMARY,
      composition: buildComposition(),
      sampleItems: SAMPLE_ITEMS.map((item) => ({ ...item })),
    };
  }
}
