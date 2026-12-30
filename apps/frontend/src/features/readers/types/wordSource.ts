/**
 * @file features/readers/types/wordSource.ts
 * @description The word a character sheet was opened from (Epic 54 / Story 54-4). The reader owns the
 *   type: the session word sheet passes it up through `onOpenCharacter`, so the session imports it from
 *   this feature's barrel rather than the reverse.
 */

/** The word a character sheet was opened from: "From <word> (pinyin, gloss)". */
export type WordSource = {
  glyph: string;
  pinyin: string | null;
  gloss: string | null;
};
