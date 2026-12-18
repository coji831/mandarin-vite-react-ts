/**
 * @file apps/backend/src/modules/study/services/__tests__/chunk-frame-emitter.test.ts
 * @description Unit tests for the chunk-frame emission rule (Epic 35 / Story
 * 35-7, AC12): ~20 % of the listening/speaking band, ≥ 1 at band size ≥ 3,
 * none below 3, capped at the band size.
 */
import { describe, it, expect } from "vitest";
import { CHUNK_FRAMES } from "../../data/chunk-frames.js";
import { buildChunkFrameCandidates, chunkFrameCountForBand } from "../chunk-frame-emitter.js";

describe("chunkFrameCountForBand (Story 35-7, AC12)", () => {
  it("emits no chunk frames when the band has fewer than 3 items", () => {
    expect(chunkFrameCountForBand(0)).toBe(0);
    expect(chunkFrameCountForBand(1)).toBe(0);
    expect(chunkFrameCountForBand(2)).toBe(0);
  });

  it("emits at least 1 chunk frame once the band has ≥ 3 items", () => {
    expect(chunkFrameCountForBand(3)).toBe(1);
    expect(chunkFrameCountForBand(4)).toBe(1);
    expect(chunkFrameCountForBand(5)).toBe(1);
  });

  it("follows the ~20 % rule with max(1, round(bandSize * 0.2))", () => {
    expect(chunkFrameCountForBand(9)).toBe(2); // 1.8 → 2
    expect(chunkFrameCountForBand(10)).toBe(2); // 2.0 → 2
    expect(chunkFrameCountForBand(13)).toBe(3); // 2.6 → 3
    expect(chunkFrameCountForBand(20)).toBe(4);
    expect(chunkFrameCountForBand(25)).toBe(5);
  });

  it("never exceeds the band size or the curated frame count", () => {
    for (let bandSize = 0; bandSize <= 60; bandSize += 1) {
      const count = chunkFrameCountForBand(bandSize);
      expect(count).toBeLessThanOrEqual(bandSize);
      expect(count).toBeLessThanOrEqual(CHUNK_FRAMES.length);
    }
  });
});

describe("buildChunkFrameCandidates (Story 35-7, AC12)", () => {
  it("maps the curated frames onto kind chunk_frame candidates with the chunkFrame payload", () => {
    const candidates = buildChunkFrameCandidates(2);

    expect(candidates).toHaveLength(2);
    expect(candidates[0]).toEqual({
      itemType: "chunk_frame",
      itemId: "chunk_001",
      skillDimension: null,
      hskLevel: null,
      kind: "chunk_frame",
      front: CHUNK_FRAMES[0].frame,
      back: `${CHUNK_FRAMES[0].pinyin} — ${CHUNK_FRAMES[0].gloss}`,
      pinyin: CHUNK_FRAMES[0].pinyin,
      meaning: CHUNK_FRAMES[0].gloss,
      chunkFrame: CHUNK_FRAMES[0],
    });
    expect(candidates.every((candidate) => candidate.kind === "chunk_frame")).toBe(true);
    expect(candidates.every((candidate) => candidate.chunkFrame !== undefined)).toBe(true);
    expect(new Set(candidates.map((candidate) => candidate.itemId)).size).toBe(2);
  });

  it("returns an empty list for non-positive counts and caps at the curated frame count", () => {
    expect(buildChunkFrameCandidates(0)).toEqual([]);
    expect(buildChunkFrameCandidates(-3)).toEqual([]);
    expect(buildChunkFrameCandidates(CHUNK_FRAMES.length + 10)).toHaveLength(CHUNK_FRAMES.length);
  });
});
