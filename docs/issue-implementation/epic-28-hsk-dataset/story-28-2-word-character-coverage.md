---
purpose: "Implementation record for story 28.2 — the HSK 1–2 word→character coverage helper, its Phase 3 DB check, and the failing verdict"
status: completed
last-verified: 2026-12-14
type: story
---

# Implementation 28-2: Word→Character Coverage as an Assertion

> **BR Reference:** [`docs/business-requirements/epic-28-hsk-dataset/story-28-2-word-character-coverage.md`](../../business-requirements/epic-28-hsk-dataset/story-28-2-word-character-coverage.md)
> **Last Updated:** December 14, 2026
> **Status:** Completed
> **Key Commit:** `1113585d` — feat(story-28-2): add HSK 1-2 word-character coverage check

## Technical Scope

Turn HSK 1–2 word→character coverage from an unchecked assumption into a counted, failing check in the
verify path. A pure helper measures coverage per word over the stored `WordHskLevel` / `WordCharacter` /
`Character` rows; `verify-pipeline.ts` Phase 3 fetches the small sets from Postgres, calls the helper, and
records `pass` or `fail` (the existing `fail()` makes the script exit 1). No table, column, seed JSON or
build-time warning is touched.

**Files:**

- `apps/backend/scripts/verify/word-character-coverage.ts` — **NEW**: pure
  `checkHskWordCharacterCoverage(input)` helper, input/result types, and `HSK_COVERAGE_FLOOR` (500); no
  I/O, no Prisma import, no import from `build-word-entries.ts`.
- `apps/backend/scripts/verify/verify-pipeline.ts` — **update**: Phase 3 block inside
  `runPhase3Checks` after the representative-rank check, reading the DB via Prisma and reporting
  `P3: HSK 1-2 word→character coverage`.
- `apps/backend/scripts/__tests__/word-character-coverage.test.ts` — **NEW**: 7 vitest cases over an
  inline fixture (500 synthetic covered words + targeted mutations).
- `docs/issue-implementation/epic-28-hsk-dataset/story-28-2-word-character-coverage.md` — **NEW**: this
  committed record.
- `docs/business-requirements/epic-28-hsk-dataset/story-28-2-word-character-coverage.md` — **update**:
  ACs ticked with evidence, as-built outcome, status completed.

## Implementation Details

### Helper contract

Verdict, stated in the helper's header comment:
`Verdict: FAIL — verify-pipeline.ts Phase 3 exits non-zero on any violation (no promotion story needed).`

```ts
export const HSK_COVERAGE_FLOOR = 500;

export interface HskCoverageResult {
  hskJunctionRows: number; // HSK 1-2 WordHskLevel rows (1,261 today)
  hskDistinctWords: number; // distinct HSK 1-2 wordIds (1,244 today)
  coveredWords: number; // distinct - |unlinked ∪ unresolved| (1,244 today)
  unlinkedWordIds: string[]; // HSK 1-2 words with zero WordCharacter rows (0 today)
  unresolvedWordIds: string[]; // HSK 1-2 words with a glyph not matched via WordCharacter (0 today)
  ok: boolean; // failures.length === 0
  failures: string[]; // floor + unlinked + unresolved messages
}

export function checkHskWordCharacterCoverage(input: {
  hskWordLevels: { wordId: string; hskLevel: number }[];
  words: { id: string; simplified: string | null }[];
  wordCharacters: { wordId: string; characterId: string }[];
  characters: { id: string; glyph: string }[];
}): HskCoverageResult;
```

Rules implemented:

- The set is the distinct `wordId` among `hskWordLevels` rows with `hskLevel IN (1, 2)`; rows at other
  levels are ignored. Multiple level rows for the same word count as junction rows but one distinct word.
- A word is **unlinked** if it has zero `WordCharacter` rows. It is reported only as unlinked (its zero
  rows are the root cause), not additionally as unresolved.
- A word is **unresolved** if any distinct code point of `Word.simplified` (`Array.from(simplified)`,
  empty entries ignored) is not matched by a `Character.glyph` reachable through that word's
  `WordCharacter` rows. A null or empty `simplified` has no glyphs to resolve and is not unresolved.
- `coveredWords = hskDistinctWords − |unlinked ∪ unresolved|`. Coverage is per word, never per character.
- `failures` is non-empty when `hskDistinctWords < 500`, `coveredWords < 500`, or either violation list is
  non-empty; messages name the count and a sample of word ids. `ok = failures.length === 0`. The floor is
  asserted as ≥500, never as an exact 500.

### Phase 3 integration

`runPhase3Checks` now runs a block after the representative-rank invariant. It makes four read-only
Prisma queries, scoped to the HSK 1–2 set rather than the full character table:

1. `wordHskLevel.findMany({ where: { hskLevel: { in: [1, 2] } }, select: { wordId, hskLevel } })`
2. `word.findMany({ where: { id: { in: hskWordIds } }, select: { id, simplified } })`
3. `wordCharacter.findMany({ where: { wordId: { in: hskWordIds } }, select: { wordId, characterId } })`
4. `character.findMany({ where: { id: { in: characterIds } }, select: { id, glyph } })` — only the
   character ids referenced by those junction rows, not all 10k+ characters.

When the helper is `ok`, it records:

```
pass(3, "P3: HSK 1-2 word→character coverage",
  "DB: 1,244/1,244 HSK 1-2 words covered (floor ≥500) from 1,261 junction rows; unlinked=0, unresolved=0")
```

Otherwise it records `fail(3, "P3: HSK 1-2 word→character coverage", coverage.failures.join("; "))`, and
the existing `process.exit(totalFailed > 0 ? 1 : 0)` exits non-zero. DB query errors fail the check with
the thrown message. No other Phase 3 check changed.

## Architecture Integration

```
Postgres (Word, WordHskLevel, WordCharacter, Character)
        ↓ read-only Prisma findMany (HSK 1-2 scoped)
verify-pipeline.ts runPhase3Checks → checkHskWordCharacterCoverage (pure) → pass / fail
        ↓
exit 0 (all covered, ≥500 floor) or exit 1 (any violation)
```

The check sits beside the existing Phase 3 FK/count, pair-uniqueness and sequence-order checks and reads
the database, not the seed JSON. It does not import or depend on `build-word-entries.ts`, so the
build-time warning is neither required nor suppressed. It extends the denominator and ≥500 floor fixed by
Story 28.1.

## Technical Challenges & Solutions

```
Problem: the whole Character table is large, while only the characters referenced by HSK 1-2
WordCharacter rows matter for coverage.
Solution: query WordHskLevel → Word → WordCharacter for the HSK 1-2 word ids, then fetch Character rows
only for the referenced character ids (id + glyph). The helper receives exactly those sets and stays pure.
```

```
Problem: a word with zero junction rows would fail both the unlinked and the unresolved rule if the
glyph check ran unconditionally, double-reporting one root cause.
Solution: unlinked words are detected first and skipped from the glyph-resolution check; the covered
count still uses the union of both lists.
```

### Doc Truth-Check

- [x] Endpoints match `ROUTE_PATTERNS` in `packages/shared-constants/src/index.js` (path + verb copied verbatim) — no endpoints touched
- [x] Feature/module/component names verified against `apps/backend/src/modules/` and `apps/frontend/src/features/` — none touched; scripts verified under `apps/backend/scripts/verify/` and `scripts/__tests__/`
- [x] Data source (static JSON vs Postgres/API) matches the backing service/repository code — Postgres via Prisma (`Word`, `WordHskLevel`, `WordCharacter`, `Character`)
- [x] All relative markdown links resolve
- [x] Last Updated / Last Update date is current (same commit as the edit)

> **Note:** PR / Merge Date stay literal `TBD` until the epic ships as one PR; Key Commit is backfilled from git history.

## Testing Implementation

### Unit tests

`npm run test:unit --workspace=@mandarin/backend -- scripts/__tests__/word-character-coverage.test.ts` —
**7 passed (1 file), exit 0**.

| Case                             | Fixture                                                                                   | Assertion                                                                                                             |
| -------------------------------- | ----------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| 500 covered words + non-HSK word | 500 synthetic words, glyph `字`; one `w_non_hsk` word with no HSK tag and no junction row | `ok=true`, `hskJunctionRows=500`, `hskDistinctWords=500`, `coveredWords=500`, empty lists, `w_non_hsk` not reported   |
| Below floor                      | 3 covered HSK words                                                                       | `ok=false`, failure contains "below the coverage floor of 500"                                                        |
| Deliberately unlinked word       | 500-word fixture with `w_0`'s junction row removed                                        | `unlinkedWordIds=["w_0"]`, `unresolvedWordIds=[]`, `coveredWords=499`, failure contains "zero WordCharacter rows"     |
| Unresolved glyph                 | `w_0` simplified `你好`, linked only to `c_ni` (`你`)                                     | `unresolvedWordIds=["w_0"]`, `unlinkedWordIds=[]`, `coveredWords=499`, failure contains "not resolved to a Character" |
| Null/empty simplified            | `w_0` simplified `null`, `w_1` simplified `""`                                            | `ok=true`, `unresolvedWordIds=[]`, `coveredWords=500`                                                                 |
| Duplicate level rows             | `w_0` tagged at L1 and L2                                                                 | `hskJunctionRows=2`, `hskDistinctWords=1`, `coveredWords=1`                                                           |
| Rows outside L1–2                | adds `w_hsk3` at hskLevel 3                                                               | ignored: `hskJunctionRows=500`, not reported                                                                          |

### Live Phase 3 run

`npm run db:verify:pipeline:phase3 --workspace=@mandarin/backend` — **exit 0**, Phase 3 **16/16 passed,
0 failed**, including:

```
✅  P3: representativeRank invariant (one rank-0 + contiguous 0..n per syllable)
✅  P3: HSK 1-2 word→character coverage
Passed: 16  |  Failed: 0
✅ PASS: 16/16  |  ❌ FAIL: 0
```

The script's summary prints check names; the helper result measured against the same seeded Postgres
database (one-off read-only Prisma script, deleted after the run):

| Measure                                            | Result                   |
| -------------------------------------------------- | ------------------------ |
| `WordCharacter` junction total (Q1)                | **21,715**               |
| HSK 1–2 `WordHskLevel` junction rows               | **1,261**                |
| HSK 1–2 distinct words                             | **1,244**                |
| Covered HSK 1–2 words                              | **1,244**                |
| Unlinked HSK 1–2 words (zero `WordCharacter` rows) | **0**                    |
| Unresolved HSK 1–2 words (glyph not resolved)      | **0**                    |
| Coverage floor (D1)                                | **≥500** words           |
| Helper verdict                                     | `ok=true`, `failures=[]` |

### Other checks

- `npm run typecheck --workspace=@mandarin/backend` — exit 0.
- `npm run typecheck:scripts --workspace=@mandarin/backend` — exit 2 from pre-existing errors in
  unrelated enrich/generate scripts; no error in the files touched here.
- The check is read-only: the helper has no I/O, and the Phase 3 block issues only `findMany` reads and
  the existing `count` calls — no write, update, create or delete. Seed re-run was not performed in this
  story; no seeded row is altered by the check.
