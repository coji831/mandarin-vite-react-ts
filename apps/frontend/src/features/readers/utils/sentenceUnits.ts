/**
 * @file utils/sentenceUnits.ts
 * @description Pure grouping of a reader sentence into tappable units (Epic 54 / Story 54-3).
 * Punctuation is never tappable and stays with the word before it, so it cannot wrap alone.
 */
import type { SentenceWord } from "../components/SentenceDisplay";

/** Punctuation characters that are never tappable. */
const PUNCTUATION_SET = new Set([
  "。",
  "，",
  "、",
  "？",
  "！",
  "；",
  "：",
  "“",
  "”",
  "‘",
  "’",
  "（",
  "）",
  "【",
  "】",
  "《",
  "》",
  "—",
  "…",
  "·",
  "～",
  ".",
  ",",
  "?",
  "!",
  ";",
  ":",
  '"',
  "'",
  "(",
  ")",
  "[",
  "]",
  "{",
  "}",
  "-",
  "_",
  "#",
  "@",
  "$",
  "%",
  "^",
  "&",
  "*",
  "+",
  "=",
  "|",
  "\\",
  "/",
  "<",
  ">",
  " ",
  "\t",
  "\n",
]);

function isPunctuation(glyph: string): boolean {
  for (const char of glyph) {
    if (!PUNCTUATION_SET.has(char)) return false;
  }
  return glyph.length > 0;
}

/** A tappable word with the punctuation that follows it; or punctuation with no word before it. */
export type Unit = { kind: "word"; glyph: string; tail: string } | { kind: "punct"; text: string };

/** Groups words so punctuation stays with the word before it and cannot wrap alone. */
export function groupSentenceUnits(words: SentenceWord[]): Unit[] {
  const units: Unit[] = [];
  for (const word of words) {
    if (isPunctuation(word.glyph)) {
      const last = units[units.length - 1];
      if (last && last.kind === "word") {
        last.tail += word.glyph;
      } else {
        units.push({ kind: "punct", text: word.glyph });
      }
    } else {
      units.push({ kind: "word", glyph: word.glyph, tail: "" });
    }
  }
  return units;
}
