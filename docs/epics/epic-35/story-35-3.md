---
purpose: "Story 35-3 — review item-type unification onto SRS_ITEM_TYPES, dimension-aware SRS key, word queue branch and FE picker canonical values"
status: planned
last-verified: 2026-12-18
type: story
---

# Story 35-3: Review Item-Type Unification + `word` Queue Branch

**Status:** planned

## Requirement

**As a** backend engineer, **I want** the four review item-type names collapsed onto `SRS_ITEM_TYPES`,
`word` to become a real queue, and the FE picker's `char-radical` mismatch fixed, **so that** every
review queue yields a non-empty session.

AC7 part 1: `ReviewPicker.tsx:41` sends `char-radical` while `ReviewService.ts:304` matches only the
`char` prefix, and `word` is neither prefetched nor built (D7).

### Acceptance criteria

- [ ] `normalizeReviewItemType` alias map in `srs.js`; backend matches exact normalized types (the
      `typePrefix === "char"` branch at `ReviewService.ts:304` removed); `getDueCount` uses the same
      mapper. _Verify: unit tests (alias table, legacy `pinyin`/`tones`/`radicals`/`char-radical`,
      unknown → `null`)._
- [ ] Dimension-aware prefetch key `${itemType}:${itemId}:${skillDimension ?? ""}` via one `srsKey()`
      helper; `findByUserAndTypes` adds `"word"`; new `buildWordItem` (`itemType: "word"`, default
      `skillDimension: digital_recognition`). _Verify: same-word different-dimension collision test._
- [ ] FE `ReviewPicker` sends canonical values (`character-radical`); FE `ReviewItemType` gains
      `"word"`; `reviewStrategyRegistry` gains a `word` alias reusing the pinyin step;
      `guestReviewSource` follows. _Verify: FE review tests._
- [ ] Integration test: the four review-lane types (`pinyin-syllable`, `tone-syllable`, `radical`,
      `character-radical`) plus `word` yield non-empty sessions (AC7 part 1). _Verify: integration
      test._

### Rules

- `SRS_ITEM_TYPES` is unchanged (5 members); canonical values unchanged; legacy aliases
  (`?type=pinyin`, `tones`, `radicals`, `char-radical`) stay accepted server-side.
- Keep the `undefined` userId rejection in `findByUserAndTypes`.
- Update `ReviewPage`/`useReviewSources`/tests and `PHASE_CONFIGS` expectations for the canonical
  picker URLs.
- Every `srsByKey.get(...)` site moves to the new `srsKey()` helper; the `ReviewItem` legacy model is
  untouched.

## Verification

| Command                                           | Result                    |
| ------------------------------------------------- | ------------------------- |
| `npm run typecheck --workspace=@mandarin/backend` | pending — filled at close |
| `npm test` (changed)                              | pending — filled at close |
| `npm run format:check:changed`                    | pending — filled at close |

## Status

- Commits: —
- Not done / limitations: review lanes only; quiz-failure → review lands in 35-4.
