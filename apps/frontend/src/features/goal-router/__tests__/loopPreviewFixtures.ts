/**
 * @file __tests__/loopPreviewFixtures.ts
 * @description Shared fixtures for the goal-router preview tests (Epic 35 /
 * Story 35-14). Shapes mirror the server `LoopPreviewResponse` contract;
 * `standardHsk` mirrors the real `StandardHskLoopPreviewProvider` output and
 * `fastCasual` stands in for the Epic 38 fixture provider (the real backend
 * returns `fastCasual: null` in 35).
 */
import type { LoopPreview, LoopPreviewResponse } from "@mandarin/shared-types";

function clonePreview(preview: LoopPreview): LoopPreview {
  return {
    ...preview,
    composition: preview.composition.map((band) => ({ ...band })),
    sampleItems: preview.sampleItems.map((item) => ({ ...item })),
  };
}

export const STANDARD_HSK_PREVIEW: LoopPreview = {
  track: "standard_hsk",
  title: "Standard HSK Loop",
  summary:
    "A balanced daily loop across listening and speaking, reading recognition, and the HSK 1–2 writing subset.",
  composition: [
    { skillMode: "listening_speaking", min: 0.4, max: 0.5 },
    { skillMode: "reading_recognition", min: 0.4, max: 0.45 },
    { skillMode: "writing", min: 0.1, max: 0.15 },
  ],
  sampleItems: [
    {
      itemType: "chunk_frame",
      itemId: "chunk_001",
      front: "你好",
      back: "nǐ hǎo — hello",
      skillDimension: null,
      hskLevel: null,
    },
    {
      itemType: "word",
      itemId: "w_00001",
      front: "爱",
      back: "ài — to love; to be fond of; to like",
      skillDimension: "audio_spoken",
      hskLevel: 1,
    },
    {
      itemType: "word",
      itemId: "w_00209",
      front: "老师",
      back: "lǎoshī — teacher",
      skillDimension: "digital_recognition",
      hskLevel: 1,
    },
    {
      itemType: "word",
      itemId: "w_00002",
      front: "爱好",
      back: "àihào — hobby; interest",
      skillDimension: "digital_recognition",
      hskLevel: 1,
    },
    {
      itemType: "character",
      itemId: "ch_23398",
      front: "学",
      back: "xué — learning, knowledge; to study",
      skillDimension: "handwriting",
      hskLevel: 1,
    },
  ],
};

/** Mirrors the real `FastCasualLoopPreviewProvider` output (Epic 38 / Story 38-5). */
export const FAST_CASUAL_PREVIEW: LoopPreview = {
  track: "fast_casual",
  title: "Fast Casual Loop",
  summary:
    "A spoken-first daily loop: mostly listening and speaking, a little reading recognition, and no writing.",
  composition: [
    { skillMode: "listening_speaking", min: 0.75, max: 0.85 },
    { skillMode: "reading_recognition", min: 0.15, max: 0.25 },
    { skillMode: "writing", min: 0, max: 0 },
  ],
  sampleItems: [
    {
      itemType: "chunk_frame",
      itemId: "chunk_001",
      front: "你好",
      back: "nǐ hǎo — hello",
      skillDimension: null,
      hskLevel: null,
    },
    {
      itemType: "word",
      itemId: "w_00001",
      front: "爱",
      back: "ài — to love; to be fond of; to like",
      skillDimension: "audio_spoken",
      hskLevel: 1,
    },
    {
      itemType: "word",
      itemId: "w_00003",
      front: "八",
      back: "bā — eight",
      skillDimension: "audio_spoken",
      hskLevel: 1,
    },
    {
      itemType: "word",
      itemId: "w_00002",
      front: "爱好",
      back: "àihào — hobby; interest",
      skillDimension: "digital_recognition",
      hskLevel: 1,
    },
  ],
};

/** A null-provider response: standard preview present, fast_casual slot null (honest empty state). */
export function makePreviewResponse(
  overrides: Partial<LoopPreviewResponse> = {},
): LoopPreviewResponse {
  return {
    standardHsk: clonePreview(STANDARD_HSK_PREVIEW),
    fastCasual: null,
    ...overrides,
  };
}

/** The real backend response since Epic 38: both providers registered. */
export function makeBothLoopsResponse(): LoopPreviewResponse {
  return {
    standardHsk: clonePreview(STANDARD_HSK_PREVIEW),
    fastCasual: clonePreview(FAST_CASUAL_PREVIEW),
  };
}
