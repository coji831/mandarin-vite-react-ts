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

export const FAST_CASUAL_PREVIEW: LoopPreview = {
  track: "fast_casual",
  title: "Fast Casual Loop",
  summary: "A light everyday loop for travel, family, and speaking — no writing subset.",
  composition: [
    { skillMode: "listening_speaking", min: 0.4, max: 0.5 },
    { skillMode: "reading_recognition", min: 0.4, max: 0.45 },
    { skillMode: "writing", min: 0.1, max: 0.15 },
  ],
  sampleItems: [
    {
      itemType: "chunk_frame",
      itemId: "chunk_101",
      front: "谢谢",
      back: "xièxie — thank you",
      skillDimension: null,
      hskLevel: null,
    },
    {
      itemType: "word",
      itemId: "fc_00001",
      front: "咖啡",
      back: "kāfēi — coffee",
      skillDimension: "audio_spoken",
      hskLevel: 1,
    },
    {
      itemType: "word",
      itemId: "fc_00002",
      front: "朋友",
      back: "péngyou — friend",
      skillDimension: "digital_recognition",
      hskLevel: 1,
    },
    {
      itemType: "word",
      itemId: "fc_00003",
      front: "吃饭",
      back: "chīfàn — to eat a meal",
      skillDimension: "audio_spoken",
      hskLevel: 1,
    },
  ],
};

/** The real backend response in 35: standard preview present, fast_casual null. */
export function makePreviewResponse(
  overrides: Partial<LoopPreviewResponse> = {},
): LoopPreviewResponse {
  return {
    standardHsk: clonePreview(STANDARD_HSK_PREVIEW),
    fastCasual: null,
    ...overrides,
  };
}

/** Both-loops response for the injectable fixture provider proof. */
export function makeBothLoopsResponse(): LoopPreviewResponse {
  return {
    standardHsk: clonePreview(STANDARD_HSK_PREVIEW),
    fastCasual: clonePreview(FAST_CASUAL_PREVIEW),
  };
}
