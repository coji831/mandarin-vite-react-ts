/**
 * @file apps/backend/scripts/verify/word-character-coverage.ts
 * @description Pure coverage check for HSK 1-2 words and their constituent
 *   characters: every HSK 1-2 word must have at least one WordCharacter row
 *   and every glyph of its `simplified` form must resolve to a Character.glyph
 *   through those rows.
 *
 * Verdict: FAIL — verify-pipeline.ts Phase 3 exits non-zero on any violation (no promotion story needed).
 *
 * Why it exists: the junction table exists and is populated, but nothing
 * asserted coverage — an unresolved glyph was only a build-time warning in
 * build-word-entries.ts that no gate read. This helper turns coverage into a
 * counted assertion, measured per word against the seeded database, with a
 * coverage floor of at least 500 HSK 1-2 words.
 *
 * Shared by verify-pipeline.ts (Phase 3 DB) and unit-tested in
 * scripts/__tests__. Pure — no I/O, no Prisma import.
 */

export interface HskWordRow {
  wordId: string;
  hskLevel: number;
}

export interface WordRowLite {
  id: string;
  simplified: string | null;
}

export interface WordCharacterLite {
  wordId: string;
  characterId: string;
}

export interface CharacterGlyph {
  id: string;
  glyph: string;
}

export interface HskCoverageResult {
  hskJunctionRows: number;
  hskDistinctWords: number;
  coveredWords: number;
  unlinkedWordIds: string[];
  unresolvedWordIds: string[];
  ok: boolean;
  failures: string[];
}

export const HSK_COVERAGE_FLOOR = 500;

const MAX_IDS_IN_FAILURE = 10;

function sampleIds(ids: string[]): string {
  const sample = ids.slice(0, MAX_IDS_IN_FAILURE).join(", ");
  return ids.length > MAX_IDS_IN_FAILURE ? `${sample}, …` : sample;
}

/**
 * Check word -> character coverage over the HSK 1-2 set.
 *
 * The set is the distinct `wordId` among `hskWordLevels` rows with
 * `hskLevel IN (1, 2)`. A word is:
 * - **unlinked** when it has zero `WordCharacter` rows;
 * - **unresolved** when any distinct code point of `Word.simplified` has no
 *   matching `Character.glyph` among the word's `WordCharacter` rows.
 *
 * A word with a null or empty `simplified` has no constituent glyphs to
 * resolve, so it is not reported as unresolved (it still needs a junction row
 * to avoid being unlinked). Unlinked words are reported only as unlinked —
 * their lack of rows is the root cause, not a separate glyph failure.
 *
 * `coveredWords = hskDistinctWords − |unlinked ∪ unresolved|`. Coverage is
 * per word, never per character.
 */
export function checkHskWordCharacterCoverage(input: {
  hskWordLevels: HskWordRow[];
  words: WordRowLite[];
  wordCharacters: WordCharacterLite[];
  characters: CharacterGlyph[];
}): HskCoverageResult {
  const { hskWordLevels, words, wordCharacters, characters } = input;

  const hskRows = hskWordLevels.filter((r) => r.hskLevel === 1 || r.hskLevel === 2);
  const hskWordIds = new Set<string>();
  for (const r of hskRows) hskWordIds.add(r.wordId);

  const wordById = new Map<string, WordRowLite>();
  for (const w of words) wordById.set(w.id, w);

  const glyphById = new Map<string, string>();
  for (const c of characters) glyphById.set(c.id, c.glyph);

  const characterIdsByWord = new Map<string, string[]>();
  for (const wc of wordCharacters) {
    const list = characterIdsByWord.get(wc.wordId);
    if (list) list.push(wc.characterId);
    else characterIdsByWord.set(wc.wordId, [wc.characterId]);
  }

  const unlinkedWordIds: string[] = [];
  const unresolvedWordIds: string[] = [];

  for (const wordId of [...hskWordIds].sort()) {
    const characterIds = characterIdsByWord.get(wordId);
    if (!characterIds || characterIds.length === 0) {
      unlinkedWordIds.push(wordId);
      continue;
    }

    const resolvedGlyphs = new Set<string>();
    for (const characterId of characterIds) {
      const glyph = glyphById.get(characterId);
      if (glyph !== undefined) resolvedGlyphs.add(glyph);
    }

    const simplified = wordById.get(wordId)?.simplified ?? "";
    for (const glyph of new Set(Array.from(simplified))) {
      if (glyph === "") continue;
      if (!resolvedGlyphs.has(glyph)) {
        unresolvedWordIds.push(wordId);
        break;
      }
    }
  }

  const hskDistinctWords = hskWordIds.size;
  const failingWordIds = new Set([...unlinkedWordIds, ...unresolvedWordIds]);
  const coveredWords = hskDistinctWords - failingWordIds.size;

  const failures: string[] = [];
  if (hskDistinctWords < HSK_COVERAGE_FLOOR) {
    failures.push(
      `HSK 1-2 distinct words ${hskDistinctWords} is below the coverage floor of ${HSK_COVERAGE_FLOOR}; the set must hold at least ${HSK_COVERAGE_FLOOR} words`,
    );
  }
  if (coveredWords < HSK_COVERAGE_FLOOR) {
    failures.push(
      `covered HSK 1-2 words ${coveredWords} is below the coverage floor of ${HSK_COVERAGE_FLOOR} (covered = ${hskDistinctWords} distinct - ${failingWordIds.size} unlinked/unresolved)`,
    );
  }
  if (unlinkedWordIds.length > 0) {
    failures.push(
      `${unlinkedWordIds.length} HSK 1-2 word(s) have zero WordCharacter rows: ${sampleIds(unlinkedWordIds)}`,
    );
  }
  if (unresolvedWordIds.length > 0) {
    failures.push(
      `${unresolvedWordIds.length} HSK 1-2 word(s) have a constituent glyph not resolved to a Character via WordCharacter: ${sampleIds(unresolvedWordIds)}`,
    );
  }

  return {
    hskJunctionRows: hskRows.length,
    hskDistinctWords,
    coveredWords,
    unlinkedWordIds,
    unresolvedWordIds,
    ok: failures.length === 0,
    failures,
  };
}
