/**
 * @file constants/subset.ts
 * @description The HSK 1-2 writing subset the canvas can reach (Epic 36 / Story 36-5).
 * Glyphs mirror `Character.isHskHandwritingSubset` in `content/seed/phase2`; the
 * reachable-set test compares this list to the seed. Enforcement stays server-side (36-2).
 */
export const SUBSET_CHARACTERS: readonly string[] = Array.from(
  "不人子一大心出上动发下手有生地来头气儿力开意面车外水得分好学事行自会公成时天长理用说中高过后定实机体年到重情家前口于相打小合期可作主起同当通电方场路然点风见日名道交工为对看能度身着信国难处多是明以收边茶喝",
);

export function resolveSubsetCharacter(candidate: string): string {
  return SUBSET_CHARACTERS.includes(candidate) ? candidate : "";
}
