---
purpose: "Story 39-1 — Pure mode resolver and pivot signal"
status: completed
last-verified: 2026-12-19
type: story
---

# Story 39-1: Pure mode resolver and pivot signal

**Status:** completed

## Requirement

**As a** backend engineer, **I want** one pure resolver for the reader render mode, **so that** every passage response derives its mode from track and state in one place.

The pivot is an input here, not a computation: the signal is a fixture of `false` until Epic 40.

### Acceptance criteria

- [x] `resolveReaderMode({ track, pivotReached, hasMasteredAudioSpoken })` returns `pinyin_assisted`, `rolling_preview` or `clean_hanzi` per the precedence in Rules. Verify: unit test over every branch.
- [x] A `PivotSignal` injection token is provided with a fixture value `false`; a fixture-`true` test proves `clean_hanzi` wins. Verify: unit test.
- [x] `hasMasteredAudioSpoken` is computed with the shared `isMastered` over `audio_spoken` evidence. Verify: test with one mastered and one unmastered row.
- [x] No local mastered rule and no import of `PIVOT_MASTERED_SPOKEN_MIN`. Verify: grep.

### Rules

- Precedence: `pivotReached` -> `clean_hanzi`; `standard_hsk` -> `clean_hanzi`; `fast_casual` AND `hasMasteredAudioSpoken` -> `rolling_preview`; otherwise `pinyin_assisted`, including `null` track and guest.
- Pure function: no Prisma, no request object. Callers pass the values in.
- Wire values are the epic names; research aliases are not used on the wire.
- Imports `isMastered` from `packages/shared-constants` only (Epic 35 owns the seam).

## Verification

| Command                                                              | Result                                                                                                  |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `npx prettier --write` on the touched code, test and doc files       | pass (files unchanged or formatted)                                                                     |
| `npm run format:check` (row 1)                                       | pass (after format commit `ad365b69`)                                                                   |
| `npm run lint` (row 2)                                               | pass, 0 errors (30 pre-existing warnings)                                                               |
| `npm run lint:css --workspace=@mandarin/frontend` (row 3)            | pass                                                                                                    |
| `npm run build` (row 4)                                              | pass                                                                                                    |
| `npm test` (row 5, changed scope)                                    | pass                                                                                                    |
| `npx vitest run src/modules/readers` in `apps/backend` (story tests) | pass: readers module 7 files, 85 tests; the two new files 2 files, 19 tests                             |
| `rg PIVOT_MASTERED_SPOKEN_MIN apps/backend/src/modules/readers`      | no match in `readerMode.ts` or `pivotSignal.ts`; the seam guard test in `readerMode.test.ts` asserts it |
| `npm run check:commit-message` (row 21)                              | pending commit (reads git history)                                                                      |

## Status

- Commits: one commit, `feat(epic-39): add reader render-mode resolver` (SHA derived at epic close, per epic-build).
- Landed: `resolveReaderMode` and `hasMasteredAudioSpoken` (pure, `apps/backend/src/modules/readers/services/readerMode.ts`), the `PIVOT_SIGNAL` token bound to `PIVOT_SIGNAL_FIXTURE` (`services/pivotSignal.ts`, provided in `readers.module.ts`), and their tests.
- Not done / limitations: the track is not read from `LearnerTrackService.getTrack` in this story; the resolver takes `track` as an input and the passage service that calls `getTrack` lands in 39-2.
