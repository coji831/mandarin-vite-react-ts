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
- [x] `POST /v1/review/result` accepts `itemType: "word"` with `skillDimension` from the lookup, confirmed by test; no fallback route needed. Verify: `ReviewService.test.ts` "reads and writes the given dimension" (word, `audio_spoken`) and `review-nest.controller.test.ts` "forwards a valid skillDimension" (word, `digital_recognition` and `audio_spoken`).

## Rules

- Route constant: `packages/shared-constants/src/index.js` (readers block, `:60-67`).
- Save write: `apps/backend/src/modules/review/nest/review-nest.controller.ts:169`; skill dimensions from `packages/shared-constants/src/srs.js:14-22`.
- Reader saves use only `audio_spoken` and `digital_recognition`.

## Decisions

- **Save path is the existing review route.** `ReviewService.recordRating` accepts `itemType: "word"` with both reader dimensions (`digital_recognition` projects recognition; `audio_spoken` writes mastery evidence). No thin readers route and no second store.
- **Response carries `wordId`.** Review rows key on `Word.id`, not on the glyph. The epic seam text names `itemId = glyph`; following it would write rows the review queue never reads. `wordId` is added to the specified five fields and is the `itemId` for the save. The epic seam text should be corrected at epic close.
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

## Status

- Commits: one commit, `feat(epic-39): add word lookup and server-derived save dimension`.
- Landed: word lookup route, service and repository query; server-derived `saveDimension`; `ROUTE_PATTERNS` entry; openapi path; optional-auth inventory rows; the `clean_hanzi` word-pinyin fix; tests.
- Not done / limitations: the one-tap save UI and popover belong to 39-5. Tier 2 gates run at epic close. The `findPassages` identity gap is carried unchanged (`readers-nest.controller.ts`, known gap).
