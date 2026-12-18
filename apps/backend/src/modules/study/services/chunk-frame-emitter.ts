/**
 * @file apps/backend/src/modules/study/services/chunk-frame-emitter.ts
 * @description Formulaic chunk-frame emission rule (Epic 35 / Story 35-7,
 * AC12, D6).
 *
 * Chunk frames occupy seats inside the listening/speaking band — they are not
 * a topping, so the band item count stays equal to its allocated count:
 *   - band size < 3 → 0 chunk frames (the ≥ 1 rule needs a band of ≥ 3 items);
 *   - band size ≥ 3 → `max(1, round(bandSize * 0.2))` chunk frames, capped at
 *     the band size and at the curated frame count.
 */
import type { FormulaicChunkFrame } from "@mandarin/shared-types";
import { CHUNK_FRAMES } from "../data/chunk-frames.js";
import type { StudyCandidate } from "../types/index.js";

/** ~20 % of the listening band, ≥ 1 at band size ≥ 3, capped at the band size. */
export function chunkFrameCountForBand(bandSize: number): number {
  const size = Math.floor(bandSize);
  if (size < 3) return 0;
  const share = Math.max(1, Math.round(size * 0.2));
  return Math.min(size, CHUNK_FRAMES.length, share);
}

function toChunkFrameCandidate(frame: FormulaicChunkFrame, index: number): StudyCandidate {
  return {
    itemType: "chunk_frame",
    itemId: `chunk_${String(index + 1).padStart(3, "0")}`,
    // Chunk frames are a module-local constant, not an SRS item — no skill
    // dimension (same convention as queue-level grammar patterns).
    skillDimension: null,
    hskLevel: null,
    kind: "chunk_frame",
    front: frame.frame,
    back: `${frame.pinyin} — ${frame.gloss}`,
    pinyin: frame.pinyin,
    meaning: frame.gloss,
    chunkFrame: frame,
  };
}

/** Build `count` deterministic chunk-frame candidates from the curated list. */
export function buildChunkFrameCandidates(count: number): StudyCandidate[] {
  const take = Math.max(0, Math.min(Math.floor(count), CHUNK_FRAMES.length));
  return CHUNK_FRAMES.slice(0, take).map((frame, index) => toChunkFrameCandidate(frame, index));
}
