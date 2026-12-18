---
purpose: "Story 35-3 — review item-type unification onto SRS_ITEM_TYPES, dimension-aware SRS key, word queue branch and FE picker canonical values"
status: completed
last-verified: 2026-12-18
type: story
---

# Story 35-3: Review Item-Type Unification + `word` Queue Branch

**Status:** completed

## Requirement

**As a** backend engineer, **I want** the four review item-type names collapsed onto `SRS_ITEM_TYPES`,
`word` to become a real queue, and the FE picker's `char-radical` mismatch fixed, **so that** every
review queue yields a non-empty session.

AC7 part 1: `ReviewPicker.tsx:41` sends `char-radical` while `ReviewService.ts:304` matches only the
`char` prefix, and `word` is neither prefetched nor built (D7).

### Acceptance criteria

- [x] `normalizeReviewItemType` alias map in `srs.js`; backend matches exact normalized types (the
      `typePrefix === "char"` branch at `ReviewService.ts:304` removed); `getDueCount` uses the same
      mapper. _Verify: unit tests (alias table, legacy `pinyin`/`tones`/`radicals`/`char-radical`,
      unknown → `null`)._
- [x] Dimension-aware prefetch key `${itemType}:${itemId}:${skillDimension ?? ""}` via one `srsKey()`
      helper; `findByUserAndTypes` adds `"word"`; new `buildWordItem` (`itemType: "word"`, default
      `skillDimension: digital_recognition`). _Verify: same-word different-dimension collision test._
- [x] FE `ReviewPicker` sends canonical values (`character-radical`); FE `ReviewItemType` gains
      `"word"`; `reviewStrategyRegistry` gains a `word` alias reusing the pinyin step;
      `guestReviewSource` follows. _Verify: FE review tests._
- [x] Integration test: the four review-lane types (`pinyin-syllable`, `tone-syllable`, `radical`,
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

| Command                                                                                                                                                                                                                                            | Result                                                                                                                                         |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run typecheck --workspace=@mandarin/backend`                                                                                                                                                                                                  | Pass — `tsc --noEmit`, 0 errors                                                                                                                |
| `npm run typecheck`                                                                                                                                                                                                                                | Pass — backend + shared-utils, 0 errors                                                                                                        |
| `npm test` (changed)                                                                                                                                                                                                                               | Pass — backend no changed tests; frontend 17 files / 117 tests; shared-constants 9 / 73; shared-utils 3 / 82                                   |
| `cd apps/backend && npx vitest run src/modules/review`                                                                                                                                                                                             | Pass — 6 files / 108 tests                                                                                                                     |
| `cd apps/backend && npx vitest run --config vitest.integration.config.ts tests/integration/review-service.test.ts tests/integration/nest/review-guest-isolation.test.ts tests/integration/nest/review-parity.test.ts`                              | Pass — 3 files / 24 tests                                                                                                                      |
| `cd apps/backend && RUN_DB_WRITE_TESTS=1 npx vitest run --config vitest.integration.config.ts tests/integration/character-progress-projection.test.ts tests/integration/srs-skill-dimension.test.ts tests/integration/srs-word-dimensions.test.ts` | Pass — 3 files / 9 tests                                                                                                                       |
| `cd apps/frontend && npx vitest run --project='!storybook' src/features/review src/pages/practices src/features/quiz/components/results src/features/quiz/hooks src/shared/constants`                                                              | Pass — 19 files / 140 tests (picker canonical, word→pinyin, guest word, review page params, quiz review URL)                                   |
| `npm run lint`                                                                                                                                                                                                                                     | Pass — 0 errors (30 pre-existing frontend warnings)                                                                                            |
| `npm run build`                                                                                                                                                                                                                                    | Pass — all workspaces build                                                                                                                    |
| `npm run format:check:changed`                                                                                                                                                                                                                     | Pass — 20 changed files formatted                                                                                                              |
| `npm run design-audit:foundation`                                                                                                                                                                                                                  | Pass — 0 page-anatomy / mode-chrome / session findings                                                                                         |
| `npm run check:design-parity`                                                                                                                                                                                                                      | Pass — 45 token/var pairs                                                                                                                      |
| `npm run design-audit` (full)                                                                                                                                                                                                                      | Baseline — 271 errors / 391 warnings / 662 findings, identical to the pinned pre-change baseline, no new findings (exit 1 is the pinned floor) |
| `npm run check:module-boundaries`                                                                                                                                                                                                                  | Pass — shared never imports features/modules                                                                                                   |

## Status

- Commits: backend — `apps/backend/src/modules/review/services/ReviewService.ts` (exact
  `normalizeReviewItemType` matching for `getReviewItems`/`getDueCount`, `srsKey()` dimension-aware
  prefetch, `buildWordItem` + `word` queue branch), `repositories/ReviewRepository.ts` +
  `types/review.ts` (HSK 1–2 `findWordReviewPool` via `WordHskLevel`, `skillDimension` on review item
  output); frontend — `ReviewPicker` emits canonical `SRS_ITEM_TYPES` values (labels/copy unchanged),
  `ReviewItemType` gains `"word"`, `reviewStrategyRegistry` aliases `word` to the pinyin strategy,
  `guestReviewSource` normalizes canonical/legacy types and derives `word` items from the public
  syllable pool, `ReviewPage`/`useReviewSources`/`useReview` canonicalize with legacy-alias
  resolution, `QuizResults` review links use canonical queue values, review `docs/design.md` updated;
  tests cover alias table, `srsKey` null/dimension collision, `buildWordItem`, picker canonical
  emission, `word`→pinyin step, guest source canonical/word handling, ReviewPage canonical/legacy
  params, quiz review URLs, and `PHASE_CONFIGS` canonical review lane types.
- Not done / limitations: quiz-failure → review lands in 35-4.
