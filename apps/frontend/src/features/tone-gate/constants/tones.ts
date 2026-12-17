/**
 * @file features/tone-gate/constants/tones.ts
 * @description Reference content for gate steps 1–2 (initials/finals, the four
 * tones + neutral) and the target-contour builder for step 3 (Epic 31 Story
 * 31-8; design gate 2026-12-14).
 *
 * Reference text is standard Mandarin phonetics — no tone-grading claim (Q11
 * gate, design gate decision 4).
 */
import type { PitchContourPoint } from "shared/components";

/** One tone reference row: label, sample mark, example and plain description. */
export type ToneReference = {
  tone: 1 | 2 | 3 | 4 | 5;
  label: string;
  mark: string;
  example: string;
  description: string;
};

/** The four tones plus the neutral tone (step 2 reference). */
export const TONE_REFERENCES: readonly ToneReference[] = [
  {
    tone: 1,
    label: "Tone 1",
    mark: "ā",
    example: "妈 mā",
    description: "High and level.",
  },
  {
    tone: 2,
    label: "Tone 2",
    mark: "á",
    example: "麻 má",
    description: "Rising from low to high.",
  },
  {
    tone: 3,
    label: "Tone 3",
    mark: "ǎ",
    example: "马 mǎ",
    description: "Low, dipping, then rising.",
  },
  {
    tone: 4,
    label: "Tone 4",
    mark: "à",
    example: "骂 mà",
    description: "Falling from high to low.",
  },
  {
    tone: 5,
    label: "Neutral tone",
    mark: "a",
    example: "吗 ma",
    description: "Light and short, with no tone mark.",
  },
];

/** Standard Mandarin initials (step 1 reference). */
export const PINYIN_INITIALS: readonly string[] = [
  "b",
  "p",
  "m",
  "f",
  "d",
  "t",
  "n",
  "l",
  "g",
  "k",
  "h",
  "j",
  "q",
  "x",
  "zh",
  "ch",
  "sh",
  "r",
  "z",
  "c",
  "s",
];

/** Standard Mandarin finals (step 1 reference). */
export const PINYIN_FINALS: readonly string[] = [
  "a",
  "o",
  "e",
  "i",
  "u",
  "ü",
  "ai",
  "ei",
  "ao",
  "ou",
  "an",
  "en",
  "ang",
  "eng",
  "ong",
  "ia",
  "ie",
  "iao",
  "iu",
  "ian",
  "in",
  "iang",
  "ing",
  "iong",
  "ua",
  "uo",
  "uai",
  "ui",
  "uan",
  "un",
  "uang",
  "ueng",
  "üe",
  "üan",
  "ün",
];

/**
 * Reference pitch levels (0–5) for each tone number. Neutral tone (5) sits at
 * mid level; an unknown tone number falls back to the neutral shape.
 */
const TONE_LEVELS: Record<number, readonly number[]> = {
  1: [5, 5],
  2: [3, 5],
  3: [2, 1, 4],
  4: [5, 1],
  5: [3, 3],
};

function levelsForTone(tone: number): readonly number[] {
  return TONE_LEVELS[tone] ?? TONE_LEVELS[5];
}

/**
 * Build the two-syllable reference contour for a drill: the first syllable
 * occupies t ∈ [0, 0.5], the second t ∈ [0.5, 1]. Levels are normalised 0–5
 * (`PitchContourPoint`).
 */
export function drillTargetContour(firstTone: number, secondTone: number): PitchContourPoint[] {
  const toPoints = (levels: readonly number[], offset: number): PitchContourPoint[] =>
    levels.map((level, index) => ({
      t: offset + (levels.length > 1 ? (index / (levels.length - 1)) * 0.5 : 0),
      level,
    }));
  return [...toPoints(levelsForTone(firstTone), 0), ...toPoints(levelsForTone(secondTone), 0.5)];
}
