/**
 * @file utils/typingDrill.ts
 * @description Pure rules for the Pinyin typing drill (Epic 54 / Story 54-5): which words the
 * drill shows, and in what order. No React, no API: the texts are passed in, so the rules are
 * tested without a server.
 *
 * A word is shown when it is Hanzi and the text gives its pinyin. A word the learner does not
 * know yet comes first; a guest knows nothing by the server's count, so a guest gets the words
 * in text order. Each word appears once, and the drill shows at most `TYPING_WORD_LIMIT`.
 */
import type { PassageDetailApiResponse } from "../types/api";

/** The most words one drill shows (Story 54-5 AC). */
export const TYPING_WORD_LIMIT = 10;

/** One word the drill asks the learner to type: its Hanzi and the pinyin the text gives. */
export type TypingWord = {
  glyph: string;
  pinyin: string;
};

/** A word is Hanzi only: punctuation and Latin text never reach the drill. */
const HANZI_WORD = /^\p{Script=Han}+$/u;

/**
 * The drill's words from the texts at the chosen level, in drill order: unknown words in text
 * order, then known words in text order, cut to `limit`. A token with no pinyin is skipped.
 */
export function pickTypingWords(
  texts: readonly PassageDetailApiResponse[],
  limit: number = TYPING_WORD_LIMIT,
): TypingWord[] {
  const unknown: TypingWord[] = [];
  const known: TypingWord[] = [];
  const seen = new Set<string>();

  for (const text of texts) {
    for (const sentence of text.sentences) {
      for (const word of sentence.words) {
        if (!HANZI_WORD.test(word.glyph) || !word.pinyin || seen.has(word.glyph)) continue;
        seen.add(word.glyph);
        const entry: TypingWord = { glyph: word.glyph, pinyin: word.pinyin };
        (word.isKnown ? known : unknown).push(entry);
      }
    }
  }

  return [...unknown, ...known].slice(0, limit);
}
