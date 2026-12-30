# Story 54-6: Read step in the daily run

**Status:** completed

## Requirement

**As a** learner, **I want** today's reading to be a real next text, **so that** the run teaches something new.

Replaces the three epic 51 stubs: the first library passage, pinyin as "meaning", and no slow playback.

### Acceptance criteria

- [ ] The step list returns `read` (count 1) when the learner has an unfinished text at HSK 1 and has finished none today.
- [ ] The run shows that text's first sentence, its translation behind "Show meaning", and "Play slowly".
- [ ] Completing the step marks nothing finished; the text stays on the list until it is read in the reader.
- [ ] Today's review count does not include the read step; "Read 1 short story" shows only when the step exists.
- [ ] With nothing to review, Today's plan line has no "Review 0 words" part and the run opens at the read step.
- [ ] `GET /v1/assistant/daily-steps` takes `tzOffsetMinutes` (minutes east of UTC, default 0) to decide "finished today".
- [ ] The run's "% words you know" uses the `knownShare` rule, not the stored `knownWordRatio`.

### Screens

| Screen                               | Controls (variant · text → target) | States                                       | Value sources                 |
| ------------------------------------ | ---------------------------------- | -------------------------------------------- | ----------------------------- |
| `session-read`, `session-read-rated` | unchanged                          | as epic 51, plus no text left (step skipped) | step list; `GET passages/:id` |

### Rules

- "Today" uses the same time zone offset rule as Progress (epic 53).
- The server does not know the device level; the step uses HSK 1 until epic 55 stores a goal.
- A guest run keeps its current sample.

## Verification

Node v26.15.1 for every row.

| Command                                                                              | Result                                                                                                                                                                 |
| ------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run test:full`, per workspace: `npx vitest run` in apps/backend                 | 380 files, 3860 tests passed                                                                                                                                           |
| `npm run test:full`, per workspace: `npx vitest run` in apps/frontend                | 414 files, 3010 tests passed                                                                                                                                           |
| `npx tsc --noEmit` in apps/backend                                                   | pass                                                                                                                                                                   |
| `npx tsc --noEmit -p tsconfig.app.json` and `-p tsconfig.test.json` in apps/frontend | pass                                                                                                                                                                   |
| `npx eslint` on the changed folders                                                  | pass for backend; frontend has one warning on `pinyinLine`, an export present at the base commit                                                                       |
| `npm run format:check:changed`                                                       | 28 changed files, all formatted                                                                                                                                        |
| `npm run check`                                                                      | 11 of 13 gates pass. `check:system-map` and `check:doc-links` fail the same way on the base commit e90960ee                                                            |
| `npm run design-audit`                                                               | No errors in the touched files, advisory warnings only. Repo totals (273 errors, 384 warnings) were not compared to the base                                           |
| `npm run test:integration` in apps/backend                                           | 21 files and 13 tests failed, 373 passed, 186 skipped. Identical on the base commit: the test branch lacks column `User.startSkippedAt` (schema drift, not this story) |

## Status

- Commits: `60fc99d5` (the read step in the daily run); `a8663b70` (the docs commit that set this story's base commit ids).
- Not done / limitations:
  - The read button reads "Play", as the frame shows, not "Play slowly" as the AC text says (owner decision). The AC text is left as written.
  - The read step's time estimate is 3 minutes (owner decision).
  - When the translation is null, the "Show meaning" control is left out. The epic says all 18 texts have translations.
  - `e2e:screens` (`EPIC=54`) was not run.
  - The readers repository method that returns finish times has no test. The integration suite could not confirm it: the test branch is behind the schema.
  - Today's plan line is tested in its helper only, with no rendered read-step case.
  - The step list loads every HSK 1 passage with its content, once per call. Not measured.
