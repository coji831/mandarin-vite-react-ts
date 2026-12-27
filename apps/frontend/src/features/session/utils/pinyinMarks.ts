/**
 * @file features/session/utils/pinyinMarks.ts
 * @description Tone marks for the run's answer and miss lines (Epic 51 / Story 51-6). Marks the tone vowel of a plain
 *   pinyin syllable: a or e first, then "ou" marks the o, otherwise the last vowel. Tones 1 to 4 are marked; 0 or 5
 *   (neutral) stay plain. The item carries one tone number, so this marks one syllable.
 */
import { NEUTRAL_TONE_LABEL, TONE_LABELS } from "../constants/runCopy";

const TONE_MARKS: Readonly<Record<string, readonly string[]>> = {
  a: ["ā", "á", "ǎ", "à"],
  e: ["ē", "é", "ě", "è"],
  i: ["ī", "í", "ǐ", "ì"],
  o: ["ō", "ó", "ǒ", "ò"],
  u: ["ū", "ú", "ǔ", "ù"],
  ü: ["ǖ", "ǘ", "ǚ", "ǜ"],
};

const VOWELS = "aeiouü";

function toneVowelIndex(syllable: string): number {
  const a = syllable.indexOf("a");
  if (a >= 0) return a;
  const e = syllable.indexOf("e");
  if (e >= 0) return e;
  const ou = syllable.indexOf("ou");
  if (ou >= 0) return ou;
  for (let i = syllable.length - 1; i >= 0; i -= 1) {
    if (VOWELS.includes(syllable[i])) return i;
  }
  return -1;
}

/** Plain pinyin with the tone mark on its tone vowel; `v` is written as ü. */
export function markPinyin(plain: string, tone: number): string {
  const syllable = plain.toLowerCase().replace(/v/g, "ü");
  if (tone < 1 || tone > 4) return syllable;
  const index = toneVowelIndex(syllable);
  if (index < 0) return syllable;
  const marks = TONE_MARKS[syllable[index]];
  if (!marks) return syllable;
  return syllable.slice(0, index) + marks[tone - 1] + syllable.slice(index + 1);
}

/** "3rd tone" for tones 1 to 4, "neutral tone" for 0 and 5 and any other value. */
export function toneLabel(tone: number): string {
  return TONE_LABELS[tone] ?? NEUTRAL_TONE_LABEL;
}
