/**
 * @file features/session/utils/pinyinMarks.ts
 * @description Reads a word's stored pinyin for the run (Epic 51 / Story 51-6): tone marks and the tone names. The
 *   stored form is numbered syllables ("xi3 huan5"); already marked pinyin is accepted. A marked syllable goes on the
 *   a or e first, then the o of "ou", otherwise the last vowel.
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

function markedTone(syllable: string): number {
  for (const marks of Object.values(TONE_MARKS)) {
    const tone = marks.findIndex((mark) => syllable.includes(mark));
    if (tone >= 0) return tone + 1;
  }
  return 5;
}

function readSyllable(raw: string): { text: string; tone: number } {
  const lower = raw.toLowerCase().replace(/u:|v/g, "ü");
  const numbered = /^(.*?)([0-5])$/.exec(lower);
  if (!numbered) return { text: lower, tone: markedTone(lower) };
  const [, syllable, digit] = numbered;
  const tone = Number(digit) || 5;
  const index = toneVowelIndex(syllable);
  const marks = index < 0 ? undefined : TONE_MARKS[syllable[index]];
  if (tone > 4 || !marks) return { text: syllable, tone };
  return { text: syllable.slice(0, index) + marks[tone - 1] + syllable.slice(index + 1), tone };
}

export type ReadPinyin = {
  /** The marked pinyin with its syllables joined, as the wireframe writes it ("xǐhuan"). */
  marked: string;
  /** One tone per syllable; 5 is neutral. */
  tones: number[];
};

export function readPinyin(pinyin: string): ReadPinyin {
  const syllables = pinyin.trim().split(/\s+/).filter(Boolean).map(readSyllable);
  return {
    marked: syllables.map((syllable) => syllable.text).join(""),
    tones: syllables.map((syllable) => syllable.tone),
  };
}

/** "3rd tone, then neutral"; one syllable reads "3rd tone" or "neutral tone". */
export function toneNames(tones: readonly number[]): string {
  return tones
    .map((tone, i) => TONE_LABELS[tone] ?? (i === 0 ? NEUTRAL_TONE_LABEL : "neutral"))
    .join(", then ");
}
