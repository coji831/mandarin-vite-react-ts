---
purpose: "Story 39-3 — Word lookup and save dimension"
status: completed
last-verified: 2026-12-19
type: story
---

# Story 39-3: Word lookup and save dimension

**As a** reader, **I want** a tapped word to return its pinyin, tone numbers and gloss with the right save dimension, **so that** one tap saves it to the review queue for the skill I am training.

The save dimension is decided on the server from the learner's track, so the client cannot pick it.

## Acceptance criteria

- [x] `GET /v1/readers/words/:glyph` returns `{ glyph, pinyin, toneNumbers, gloss, saveDimension }`, with an additive `wordId` (see Decisions). Verify: contract test (`readers-word-openapi.test.ts`) and controller test (`getWord`).
- [x] `saveDimension` is `digital_recognition` on `standard_hsk`, `audio_spoken` on `fast_casual`, `null` for a guest; a client-supplied value is ignored. Verify: three-track test (`ReadersService.test.ts`, `lookupWord`), helper test (`wordLookup.test.ts`), query rejection (`readers-nest-controller.test.ts`, `getWord`).
- [x] `ROUTE_PATTERNS` gains the words route in the same commit. Verify: grep for `readersWordByGlyph` in `packages/shared-constants/src/index.js`; the optional-auth inventory row; the openapi path.
- [x] (superseded by the fix pass, see Decisions) The one-tap save posts to `POST /v1/readers/words/:wordId/save`, not to `POST /v1/review/result`. The route derives the dimension server-side from the track, takes no body or query field, and only queues the word. `POST /v1/review/result` is unchanged for the review screen. Verify: `readers-word-save.http.test.ts` (guest 401, client dimension 400, unknown id 404, no track 400), `ReadersService.saveWord.test.ts` (track to dimension; mastery and pill set unchanged after a save), `ReviewRepository.enqueueWordItem.test.ts` (update branch empty).

## Rules

- Route constant: `packages/shared-constants/src/index.js` (readers block, `:60-67`).
- Save write: `POST /v1/readers/words/:wordId/save` (`apps/backend/src/modules/readers/nest/readers-nest.controller.ts:374`), no body. The review route `apps/backend/src/modules/review/nest/review-nest.controller.ts:169` is not the save write. Skill dimensions from `packages/shared-constants/src/srs.js:14-22`.
- Reader saves use only `audio_spoken` and `digital_recognition`.

## Decisions

- **Save path is a dedicated readers route (fix pass; withdraws the earlier "existing review route" decision).** Saving through `POST /v1/review/result` is a rating: on `audio_spoken` a `rating: "again"` sets `stabilityDays` to 0 (`ReviewService.audioSpokenMasteryUpdate`), so saving an already-mastered word un-mastered it and the pill vanished on the next read. The save is now `POST /v1/readers/words/:wordId/save` (RequireAuthGuard). It derives `saveDimension` from the track (`standard_hsk` to `digital_recognition`, `fast_casual` to `audio_spoken`; no track is 400 VALIDATION_ERROR; a guest is 401), takes no body or query field (a client `skillDimension` or `saveDimension` is 400), and queues the word through `ReviewRepository.enqueueWordItem`. That creates the row when absent (due now, no history) and never writes an existing row, so no schedule, stability or production column moves. A save is not a rating, not a study (`studyCount` stays at its default) and runs no recognition projection. Same `SrsCardState` table, no second store. `POST /v1/review/result` and Epic 35's rating semantics are unchanged.
- **Response carries `wordId`.** Review rows key on `Word.id`, not on the glyph. The epic seam text names `itemId = glyph`; following it would write rows the review queue never reads. `wordId` is added to the specified five fields and is the `itemId` for the save. The epic README seam contract now names `wordId` as the save item id.
- **Neutral tone is `0`** per syllable, using the shared neutral-tone convention (`5` normalises to `0`).
- **Lookup matches `Word.simplified`** like the words module. The readers repository mirrors that query; no cross-module import.
- **Any query parameter is rejected** with 400 `VALIDATION_ERROR`, so a client-supplied `saveDimension` or `track` never reaches the service.

## Prerequisite fix (39-2 audit)

- `clean_hanzi` payloads omit word-level `pinyin` as well as sentence-level `pinyin`. Reveal data comes only from the lookup. `pinyin_assisted` and `rolling_preview` keep word pinyin. Covered by `ReadersService.test.ts` (no `pinyin` or `ruby`/`rt` key anywhere in the `clean_hanzi` payload; word pinyin kept in the other two modes).

## Verification

| Command                                                                                               | Result                                                                                                                                                                                                                                                              |
| ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npx vitest run` (readers, nest guards, review nest, goal-router and study openapi, shared-constants) | 28 files, 335 tests pass                                                                                                                                                                                                                                            |
| `npm run format:check`                                                                                | pass (all matched files formatted)                                                                                                                                                                                                                                  |
| `npm run lint`                                                                                        | 0 errors; 30 warnings, all in untouched frontend files                                                                                                                                                                                                              |
| `npm run lint:css --workspace=@mandarin/frontend`                                                     | 0 errors; 6 warnings, all in untouched stylesheets                                                                                                                                                                                                                  |
| `npm run build`                                                                                       | pass (exit 0)                                                                                                                                                                                                                                                       |
| `npm run typecheck --workspace=@mandarin/backend`                                                     | pass                                                                                                                                                                                                                                                                |
| `npm run test:full` (route change, per quality-gates)                                                 | backend 204 files / 2176 tests pass; frontend 227 files / 1741 tests pass on the rerun. One frontend test (`AuthContext.phaseGateEviction`) failed on the first run and passed on rerun and in isolation; recorded as a load-dependent flake, not in known-failures |
| `npm run check:commit-message` (gate 21)                                                              | run on the commit range after commit                                                                                                                                                                                                                                |

### Fix pass verification

| Command                                                                        | Result                                                                    |
| ------------------------------------------------------------------------------ | ------------------------------------------------------------------------- |
| `npx vitest run` (readers, review, nest guards, goal-router and study openapi) | 54 files, 593 tests pass                                                  |
| `npm run typecheck --workspace=@mandarin/backend`                              | pass                                                                      |
| `npm run format:check`                                                         | pass                                                                      |
| `npm run lint`                                                                 | 0 errors; 30 warnings, all in untouched frontend files                    |
| `npm run lint:css --workspace=@mandarin/frontend`                              | 0 errors; 6 warnings, all in untouched stylesheets                        |
| `npm run build`                                                                | exit 0                                                                    |
| `npm run check:module-boundaries`                                              | pass                                                                      |
| `npm run test:full`                                                            | backend 213 files / 2244 tests pass; frontend 235 files / 1832 tests pass |

## Status

- Commits: one commit, `feat(epic-39): add word lookup and server-derived save dimension`; the fix pass lands in `fix(epic-39): secure reader save and tighten recommendations` (no SHA here).
- Fix pass (review REJECTED): F-B1 save route (above); F-S2 backend side (no client dimension path in the reader save; the frontend switch to the new route landed in the 39-5 fix pass); F-S3 `findWordByGlyph` orders by `Word.id` ascending, so a shared glyph always returns the same word, tested with two rows that share a glyph; F-S6 is in the readers service (pill eligibility requires a non-blank pinyin); N-B2 `WORD_GLYPH_MAX_LENGTH` is module-private (the test pins the boundary literally); `WORD_ID_PATTERN` validates the save path.
- Landed: word lookup route, service and repository query; server-derived `saveDimension`; `ROUTE_PATTERNS` entry; openapi path; optional-auth inventory rows; the `clean_hanzi` word-pinyin fix; tests.
- Not done / limitations: the one-tap save UI and popover belong to 39-5. Tier 2 gates run at epic close. The `findPassages` identity gap is carried unchanged (`readers-nest.controller.ts`, known gap).
