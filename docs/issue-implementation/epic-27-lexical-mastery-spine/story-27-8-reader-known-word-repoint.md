---
purpose: "Implementation record for story 27.8 — the reader's known-word rule reads the recognition projection, with a labelled cold-start fallback"
status: completed
last-verified: 2026-12-15
type: story
---

# Implementation 27-8: Reader Known-Word Re-Point

> **BR Reference:** [`docs/business-requirements/epic-27-lexical-mastery-spine/story-27-8-reader-known-word-repoint.md`](../../business-requirements/epic-27-lexical-mastery-spine/story-27-8-reader-known-word-repoint.md)
> **Last Updated:** December 15, 2026
> **Status:** Completed — closed with Epic 27 (2026-12-13). Preserved history (superseded; corrected 2026-12-15): "In Progress — built on `epic-27-lexical-mastery-spine`, awaiting the commit gate".

## Technical Scope

One rule, stated once: a word is known when every character has `CharacterProgress.confidence > 0` — the
exact predicate the Phase 3→4 gate counts. A learner with no recognition rows falls back to the derived HSK
level, and the branch says so.

**Files:**

- `apps/backend/src/modules/readers/services/knownWords.ts` — **NEW**: `deriveKnownWordIds` (pure)
- `apps/backend/src/modules/readers/services/ReadersService.ts` — update: `computeKnownWordIds` reads the projection, fallback labelled
- `apps/backend/src/modules/readers/repositories/ReadersRepository.ts` — update: `countKnownCharacters`, `findKnownCharacterIds`, `findWordCharacters`
- `apps/backend/src/modules/readers/services/__tests__/knownWords.test.ts` — **NEW**: rule + branch tests
- `apps/backend/tests/integration/reader-known-words.test.ts` — **NEW**: opt-in DB proof

## Implementation Details

```ts
if ((await this.repository.countKnownCharacters(userId)) > 0) {
  const links = await this.repository.findWordCharacters(wordIds);
  const knownCharacterIds = new Set(
    await this.repository.findKnownCharacterIds(
      userId,
      links.map((l) => l.characterId),
    ),
  );
  return deriveKnownWordIds(links, knownCharacterIds);
}
// cold-start fallback: the derived HSK level
```

```ts
export function deriveKnownWordIds(links, knownCharacterIds): Set<string> {
  // word is known when it has >= 1 character and EVERY character is known
}
```

The word rule is deliberately the strict one (all characters), because the gate's ratio counts characters: a
word with one unknown character is exactly the word that drags the ratio down.

## Architecture Integration

`ReadersService.computeKnownWordIds` → `ReadersRepository` (projection queries) → `CharacterProgress`, the
table `RecognitionProjection` alone writes (27.4). `ProgressionService.computeKnownWordRatio` already filters
on the same column, so the library and the gate now answer from one source; no gate code changed here.

## Technical Challenges & Solutions

```
Problem: a brand-new reader has no CharacterProgress rows, so "known = all characters recognised" would report
every word unknown and could fail the comprehension gate on day one.
Solution: `countKnownCharacters > 0` selects the projection; zero selects the derived HSK level, and the branch
is a single labelled block rather than a silent default.
```

```
Problem: "known" has a word-level answer (library) and a character-level answer (gate ratio).
Solution: define the word answer over the same predicate rather than a second rule — all of a word's characters
must be known — so a disagreement can only be the strictness of one word, never a different data source.
```

### Doc Truth-Check

- [x] Endpoints match `ROUTE_PATTERNS` in `packages/shared-constants/src/index.js` (path + verb copied verbatim) — no route touched
- [x] Feature/module/component names verified against `apps/backend/src/modules/` and `apps/frontend/src/features/`
- [x] Data source (static JSON vs Postgres/API) matches the backing service/repository code — Postgres `CharacterProgress` + `WordCharacter`
- [x] All relative markdown links resolve
- [x] Last Updated / Last Update date is current (same commit as the edit)

## Testing Implementation

| Check                                               | Result                                                    |
| --------------------------------------------------- | --------------------------------------------------------- |
| `npx vitest run src/modules/readers`                | 4 files / 54 tests pass (7 new)                           |
| `RUN_DB_WRITE_TESTS=1 … reader-known-words.test.ts` | 2/2 — projected word marked known; cold learner reports 0 |
| `npm run build`                                     | exit 0                                                    |
| `npm run lint`                                      | 0 errors                                                  |

The unit suite pins the branch: with recognition rows the segmenter is never consulted, and with none the
derived level answers — so a future edit cannot silently restore the static-level path as the default.
