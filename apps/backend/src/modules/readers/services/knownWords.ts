/**
 * @file apps/backend/src/modules/readers/services/knownWords.ts
 * @description The "known word" rule shared by the library and the Phase 3→4 gate
 * (Epic 27 / Story 27-8).
 *
 * A word is known when it has at least one character and EVERY character has
 * recognition progress with `confidence > 0` — the same predicate the gate's
 * known-word ratio counts. Pure, so the rule is testable without a database.
 */

export interface WordCharacterLink {
  wordId: string;
  characterId: string;
}

export function deriveKnownWordIds(
  links: WordCharacterLink[],
  knownCharacterIds: ReadonlySet<string>,
): Set<string> {
  const charactersByWord = new Map<string, string[]>();

  for (const link of links) {
    const characters = charactersByWord.get(link.wordId);
    if (characters) {
      characters.push(link.characterId);
    } else {
      charactersByWord.set(link.wordId, [link.characterId]);
    }
  }

  const known = new Set<string>();
  for (const [wordId, characterIds] of charactersByWord) {
    if (characterIds.length > 0 && characterIds.every((id) => knownCharacterIds.has(id))) {
      known.add(wordId);
    }
  }

  return known;
}
