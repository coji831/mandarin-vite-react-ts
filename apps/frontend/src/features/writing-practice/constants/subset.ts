/**
 * @file constants/subset.ts
 * @description The HSK 1-2 writing subset the writing practice can reach (Epic 36 / Story 36-5; Epic 55 / Story 55-11).
 * `SUBSET_CHARACTERS` is the 102-character list (100 plus 茶 and 喝). Glyphs mirror `Character.isHskHandwritingSubset`
 * in `content/seed/phase2`; the reachable-set test compares these lists to the seed. Enforcement stays server-side (36-2).
 * `SUBSET_LEVEL_ONE` and `SUBSET_LEVEL_TWO` split the same list by HSK level (74 + 28); the seed test pins the split.
 */
export const SUBSET_LEVEL_ONE: readonly string[] = Array.from(
  "不人子一大出上动下手有生地来气儿开面车外水得分好学事行会时天用说中高过后机体年到重家前口打小期作起同电方场路点风见日名道工对看能身着国难多是明边茶喝",
);

export const SUBSET_LEVEL_TWO: readonly string[] = Array.from(
  "心发头力意自公成长理定实情于相合可主当通然交为度信处以收",
);

export const SUBSET_CHARACTERS: readonly string[] = [...SUBSET_LEVEL_ONE, ...SUBSET_LEVEL_TWO];

/** The HSK level of the writing list a learner picks from. */
export type WriteLevel = 1 | 2;

/** The characters offered for one level. */
export function subsetForLevel(level: WriteLevel): readonly string[] {
  return level === 1 ? SUBSET_LEVEL_ONE : SUBSET_LEVEL_TWO;
}

export function resolveSubsetCharacter(candidate: string): string {
  return SUBSET_CHARACTERS.includes(candidate) ? candidate : "";
}
