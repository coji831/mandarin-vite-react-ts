/**
 * @file features/session/utils/missTip.ts
 * @description The tip on a missed word (Epic 51 / Story 51-6): one short instruction per syllable, chosen by its tone
 *   (5 is neutral). Fixed wording, no content source. A third tone before a third tone is said as a second tone.
 */

const ORDINALS = ["first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth"];

const BY_TONE: Readonly<Record<number, (syllable: string) => string>> = {
  1: (syllable) => `hold ${syllable} high and level`,
  2: (syllable) => `raise ${syllable} from the middle`,
  3: (syllable) => `keep ${syllable} low`,
  4: (syllable) => `drop ${syllable} sharply from high`,
  5: (syllable) => `let ${syllable} fall short and light`,
};

const NO_TONES_TIP = "Listen, then copy the tones.";

export function missTip(tones: readonly number[]): string {
  if (tones.length === 0) return NO_TONES_TIP;
  const parts = tones.map((tone, i) => {
    const syllable = tones.length === 1 ? "it" : `the ${ORDINALS[i] ?? "next"}`;
    if (tone === 3 && tones[i + 1] === 3) return `say ${syllable} as a 2nd tone`;
    return (BY_TONE[tone] ?? BY_TONE[5])(syllable);
  });
  const last = parts.pop();
  const sentence = parts.length === 0 ? `${last}` : `${parts.join(", ")} and ${last}`;
  return `${sentence.charAt(0).toUpperCase()}${sentence.slice(1)}.`;
}
