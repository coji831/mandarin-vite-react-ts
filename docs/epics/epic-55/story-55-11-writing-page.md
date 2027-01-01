# Story 55-11: Writing practice and result (frontend)

**Status:** completed

## Requirement

**As a** learner, **I want** to write a character from memory and see how I did, **so that** I can practise HSK writing.

Writing practice lives in `apps/frontend/src/features/writing-practice`; the feature exports `SUBSET_CHARACTERS` from
`constants/subset.ts`, which this story expands to 102 characters with 茶 and 喝 (matching S1).

### Acceptance criteria

- [ ] `write` picks from the official list of the level and checks strokes where stroke data exists (verify: component test).
- [ ] Where a character has no stroke data, `write` offers self-grade and records it through S7 (verify: component test).
- [ ] `write-result` shows the correct count and "Next character" (verify: screen check).
- [ ] The writing canvas is a temporary local component in `writing-practice`, registered in `.github/component-registry.json`,
      with a spine issue logged to replace it (verify: registry entry present; issue link in Status).
- [ ] "Report" on `write` does not navigate; its destination is deferred to epic 57 (verify: frame check).

### Screens

| Screen       | Frame          | Controls (variant · text → target)                                                                                                        | States                                     | Value sources                                   |
| ------------ | -------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ | ----------------------------------------------- |
| write        | `write`        | RadioGroup · character pick; canvas (temporary local) · writing area; buttons · "Show strokes", "Clear", "Check"; button · "Back" → `hsk` | default, self-grade, no stroke data, error | `SUBSET_CHARACTERS` (S1); strokes where present |
| write-result | `write-result` | button · "Done" → `hsk`; button · "Next character" → `write`                                                                              | correct, partial                           | stroke result from S7 or self-grade             |

Rows that do not apply: `write-result` has no canvas.

### Rules

- Owner decision: canvas is temporary local; spine issue logged.
- The count "Correct: 9 of 9 strokes" is derived from the stroke check, not typed.
- Stroke data coverage for the 102-character list is an open item (owner/content).

## Verification

| Command                                                                                                    | Result                                                                                                                                       |
| ---------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run test` (in `apps/frontend`)                                                                        | writing-practice suite 13 of 13 pass; full run 2771 pass, 2 fail in pageReachability (`/hsk/grammar` link, from story 55-10, not this story) |
| `npm run e2e:screens --workspace=@mandarin/frontend` (with `EPIC=55`)                                      | not run (needs the running app; epic close)                                                                                                  |
| `npm run check`                                                                                            | 13 of 14 gates pass; `check:doc-links` FAIL with 0 new and 0 stale links against the baseline (pre-existing)                                 |
| `npm run lint`, `lint:css`, `build`, `format:check`                                                        | pass (0 errors; warnings are advisory)                                                                                                       |
| `npm run design-audit:foundation`, `check:page-inventory`, `check:design-parity`, `check:registry-stories` | pass                                                                                                                                         |

## Status

- Commits: `/write` now renders the write frame (HSK level and character RadioGroup, temporary writing canvas, Show strokes, Clear, Check) and the write-result frame (stroke count from the check, Done, Next character). The writing list reads 102 characters (74 at level 1, 28 at level 2, split pinned to the seed). Where the stroke data is missing, the frame offers self-grade (Got it, Missed it) through `POST /v1/study/handwriting/rate` with `mode: clean_recall`. The old trace wizard is removed from `/write`; `TraceOverlay` (the canvas) and `useTraceCycle` stay.
- Report button: drawn disabled on `write` (the frame keeps the control); its destination is deferred to epic 57.
- After the audit: `write` checks each stroke for shape and order with the stroke library's quiz (`useStrokeQuiz`), offers picks by pinyin, and `write-result` shows the pinyin and meaning. A signed-in result is saved; only a whole character written with no miss and without "Show strokes" counts as written. This replaces limitation (a) above.
- Spine issue (filed as `coji831/spine#26`): "spine: add handwriting canvas component". Replace the temporary canvas (`TraceOverlay`, registry entry `TraceOverlay`) when spine ships one.
- Not done / limitations: (a) `write-result` shows the glyph without pinyin and meaning; the frontend has no per-character data source for them. (b) Stroke-data coverage for the 102 characters is open (owner/content); characters without data self-grade at runtime. (c) The `/write` route archetype is `detail`; spine has no completion archetype. (d) `features/review` (`WRITING_SUBSET_COPY`) still reads "100 chars"; it is a separate surface and was not changed here. (e) Progress "Write" count is unchanged (level 1, 74), per owner decision.
