---
purpose: "Story 40-2 — Post-pivot band profile (backend)"
status: completed
last-verified: 2026-12-20
type: story
---

# Story 40-2: Post-pivot band profile

**Status:** completed

## Requirement

**As a** pivoted Fast Casual learner, **I want** my queue to shift to 65-70% listening and speaking, 30-35% reading and typing, and 0% writing, **so that** digital reading takes its share without any handwriting.

The pre-pivot composition is unchanged.

### Acceptance criteria

- [x] A post-pivot profile of 65-70 / 30-35 / 0 exists and is selected only when `pivoted` is true (Story 40-1).
- [x] The 80 / 20 / 0 profile in `apps/backend/src/modules/study/services/band-allocator.ts` (lines 79-84) is unchanged.
- [x] The writing band is 0 in both profiles.
- [x] A separate post-pivot bounds constant sits beside `FAST_CASUAL_BAND_BOUNDS` (`packages/shared-constants/src/study.js:33`); the existing bounds are not changed.

### Rules

- `FAST_CASUAL_BAND_BOUNDS` (0.75-0.85 / 0.15-0.25 / 0) cannot hold 65-70 / 30-35. Reusing it would fail the allocator's bound check. Finding recorded at planning, 2026-12-20.

## Verification

| Command                                           | Result                                                    |
| ------------------------------------------------- | --------------------------------------------------------- |
| `npx vitest run src/modules/study` (apps/backend) | pass: 15 files, 135 tests                                 |
| `npx vitest run` (apps/backend, full suite)       | pass: 214 files, 2293 tests                               |
| `npx vitest run packages/shared-constants`        | pass: 10 files, 93 tests                                  |
| `npm run typecheck --workspace=@mandarin/backend` | pass (exit 0)                                             |
| `npm run format:check`                            | pass                                                      |
| `npm run lint`                                    | pass: 0 errors (30 pre-existing warnings)                 |
| `npm run build`                                   | pass                                                      |
| `npm test` (changed scope)                        | pass: shared-utils 3 files, 82 tests (changed-scope only) |
| `npm run check:commit-message`                    | pass                                                      |

## Status

- Commits: see the commit that carries this story (SHA derived at close).
- Landed: `FAST_CASUAL_POST_PIVOT_BAND_BOUNDS` in `packages/shared-constants/src/study.js`, re-exported from `index.js` and declared in `index.d.ts`; `FAST_CASUAL_POST_PIVOT_BAND_PROFILE` in `apps/backend/src/modules/study/services/band-allocator.ts` (anchors 675 / 325 / 0), sharing a `toPercentBounds` helper with the unchanged pre-pivot profile; `pivoted` (optional, default false) on `StudyQueueRequest` selecting the profile and skill weights in `StudyQueueComposer.composeFastCasual`; tests in `band-allocator.test.ts`, `StudyQueueComposer.test.ts` and `study-bands.test.js`.
- Not done / limitations: the caller does not yet supply `pivoted` (`StudyQueueService` passes nothing, so it defaults to false); the real data source is Story 40-5. `npm test` changed-scope selection did not pick up the uncommitted backend edits, so the backend was verified with the explicit full-suite run above.
