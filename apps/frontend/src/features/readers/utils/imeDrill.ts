/**
 * @file utils/imeDrill.ts
 * @description Pure helpers of the Pinyin-IME drill (Epic 40 / Story 40-7).
 *
 * - `buildImeDrillItem`: the candidate set for one character (the character plus its
 *   distinct homophones under the first reading); null when fewer than two exist.
 * - `pickDrillGlyph`: the passage's drill character (the first single Han character).
 *
 * No React, no services: the hook (`hooks/useImeDrill`) fetches and the component renders.
 */
import type { CharacterHomophonesResponse } from "../types/api";

export type DrillItem = { pinyin: string; tone: number; options: string[] };

/** Deterministic, glyph-seeded order so the answer is not always first. */
function rank(seed: string, value: string): number {
  let hash = 0;
  for (const ch of `${seed}|${value}`) {
    hash = (hash * 31 + (ch.codePointAt(0) ?? 0)) >>> 0;
  }
  return hash;
}

/**
 * Builds the drill from the first reading: the character plus its homophones under
 * that reading. Null when fewer than two distinct candidates exist.
 */
export function buildImeDrillItem(
  glyph: string,
  data: CharacterHomophonesResponse,
): DrillItem | null {
  const reading = data.readings[0];
  if (!reading) return null;
  const candidates = [...new Set([glyph, ...reading.homophones.map((h) => h.glyph)])];
  if (candidates.length < 2) return null;
  const options = [...candidates].sort((a, b) => rank(glyph, a) - rank(glyph, b));
  return { pinyin: reading.pinyin, tone: reading.tone, options };
}

/**
 * The first single Han character in the passage, the drill's item. Null when the
 * passage has none.
 */
export function pickDrillGlyph(
  sentences: ReadonlyArray<{ words: ReadonlyArray<{ glyph: string }> }>,
): string | null {
  for (const sentence of sentences) {
    for (const word of sentence.words) {
      if (/^\p{Script=Han}$/u.test(word.glyph)) return word.glyph;
    }
  }
  return null;
}
