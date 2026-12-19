/**
 * @file apps/backend/src/modules/goal-router/providers/FastCasualLoopPreviewProvider.ts
 * @description Deterministic `fast_casual` loop preview provider (Epic 38 /
 * Story 38-5).
 *
 * Fills the `fastCasual` slot of the Epic 35 `LoopPreview` contract. Pure
 * module constant: no randomness, no clock, no learner state, no database
 * reads and no write (preview never commits a track). The composition reads
 * `FAST_CASUAL_BAND_BOUNDS` (80/20/0, writing exactly 0), and the sample items
 * are fixed rows from the `casualSpokenRank <= 200` set: no handwriting item
 * and no grammar item.
 */
import {
  FAST_CASUAL_BAND_BOUNDS,
  LEARNING_TRACKS,
  SKILL_DIMENSIONS,
  STUDY_SKILL_MODES,
} from "@mandarin/shared-constants";
import type {
  LoopPreview,
  LoopPreviewBand,
  LoopPreviewItem,
  LoopPreviewProvider,
  StudySkillMode,
} from "@mandarin/shared-types";

export const FAST_CASUAL_PREVIEW_TITLE = "Fast Casual Loop";
export const FAST_CASUAL_PREVIEW_SUMMARY =
  "A spoken-first daily loop: mostly listening and speaking, a little reading recognition, and no writing.";

const COMPOSITION_ORDER: readonly StudySkillMode[] = Object.freeze([
  STUDY_SKILL_MODES.LISTENING_SPEAKING,
  STUDY_SKILL_MODES.READING_RECOGNITION,
  STUDY_SKILL_MODES.WRITING,
]);

/** Fixed sample rows: one chunk frame plus top-200 casual-spoken words (seed ranks 1-3). */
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
    itemId: "w_00003",
    front: "八",
    back: "bā — eight",
    skillDimension: SKILL_DIMENSIONS.AUDIO_SPOKEN,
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
]);

function buildComposition(): LoopPreviewBand[] {
  return COMPOSITION_ORDER.map((skillMode) => {
    const bounds = FAST_CASUAL_BAND_BOUNDS[skillMode];
    return { skillMode, min: bounds.min, max: bounds.max };
  });
}

export class FastCasualLoopPreviewProvider implements LoopPreviewProvider {
  readonly track = LEARNING_TRACKS.FAST_CASUAL;

  /** Return a fresh copy of the deterministic `fast_casual` preview. */
  async getPreview(): Promise<LoopPreview> {
    return {
      track: LEARNING_TRACKS.FAST_CASUAL,
      title: FAST_CASUAL_PREVIEW_TITLE,
      summary: FAST_CASUAL_PREVIEW_SUMMARY,
      composition: buildComposition(),
      sampleItems: SAMPLE_ITEMS.map((item) => ({ ...item })),
    };
  }
}
