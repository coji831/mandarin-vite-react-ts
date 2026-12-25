---
purpose: "Story 40-5 — Pivot status and readiness endpoint (backend)"
status: completed
last-verified: 2026-12-25
type: story
---

# Story 40-5: Pivot status and readiness

**Status:** completed (2026-12-25). Deferred at the epic close (2026-12-20) for two unrecorded readiness inputs; both are now recorded.

## Requirement

**As a** learner, **I want** to see where I am against the pivot and how ready I am, **so that** the change to clean hànzi is never a surprise.

The status replaces the always-false pivot fixture that Epic 39 left in place.

### Acceptance criteria

- [x] `GET /v1/progression/pivot-status` returns `{ pivoted, track, masteredSpoken, threshold, readiness: { dependencyRatio, homophoneClusters } }`, with an OpenAPI entry.
- [x] The route is added to `ROUTE_PATTERNS` as `progressionPivotStatus` in the same commit.
- [x] `PIVOT_SIGNAL_FIXTURE` (`apps/backend/src/modules/readers/services/pivotSignal.ts`) is replaced by the real provider; the `PIVOT_SIGNAL` token is kept.
- [x] `dependencyRatio` is trailing-7-day reveal taps divided by reader tokens opened, and is `null` when the denominator is 0.
- [x] `homophoneClusters` is trailing-7-day wrong IME candidates grouped by Pinyin syllable.
- [x] Readiness never changes `pivoted` (test).

### Rules

- Readiness is diagnostic only. It is never a score and never blocks the pivot (binding AC5).
- Recommended default (owner delegated, 2026-12-20): the two metric definitions in the README BR pre-answers.
- `pivoted` takes no clock input. The 7-day readiness window is measured from an injected clock and is diagnostic only.

## Verification

| Command                                           | Result                                                                                                                               |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `npm run test:full` (apps/backend)                | pass: 222 files, 2369 tests (includes the pivot status, readiness, 120-day, OpenAPI, coverage-inventory and study queue pivot tests) |
| `npx vitest run` (packages/shared-constants)      | pass: 10 files, 99 tests (includes the `progressionPivotStatus` JS and `.d.ts` parity checks)                                        |
| `npm run typecheck --workspace=@mandarin/backend` | pass (0 errors)                                                                                                                      |
| `npm run format:check`                            | pass                                                                                                                                 |
| `npm run lint`                                    | pass: 0 errors (30 pre-existing warnings in files this story did not touch)                                                          |
| `npm run lint:css --workspace=@mandarin/frontend` | pass: 0 errors (6 pre-existing warnings, frontend untouched)                                                                         |
| `npm run build`                                   | pass                                                                                                                                 |
| `npm test` (changed scope)                        | pass: shared-constants 99 tests, shared-utils 82 tests                                                                               |
| `npm run check:commit-message` (gate 21)          | run after the story commit lands                                                                                                     |

## Close of the two readiness inputs (2026-12-25)

- `reader_tokens_opened` (`passageId`, `tokenCount` = the passage word count) is logged on each `GET /v1/readers/passages/:id` by a signed-in learner. Opening the same passage again counts again.
- `typing_candidate_wrong` (`itemId`, `syllable` = the character's first reading) is logged by the typing verify service after a wrong candidate. The candidate itself is not stored, and a character with no reading logs nothing.
- Both go through `ActivityService.record` (best-effort) and need no migration. Counting starts at deploy; earlier opens and candidates are not backfilled.
- Checked 2026-12-25: `npx vitest run` in apps/backend passed (359 files, 3677 tests before the switch metric test was added); `npm run typecheck` passed.

## Status (at epic close, 2026-12-20)

- **Status:** deferred (reason: two readiness-input ACs unmet, no recorded source). The route, the status service, the pivot provider, the study queue wiring and the clock test are complete. Two readiness inputs have no recorded data source, so `dependencyRatio` and `homophoneClusters` are in their empty state for every learner. The two ACs above stay open until the owner decides the source (see Not done).
- Commits: the story commit on branch `epic-40-rolling-lag-pivot`, subject `feat(epic-40): add pivot status route and readiness diagnostic` (SHA derived at epic close). The reveal fix is a separate commit, `fix(epic-40): reject reveal for unknown word id`, which is the only change to Story 40-4's behaviour.
- What landed:
  - `GET /v1/progression/pivot-status` (`optionalAuth`): `pivoted` from `isPivotReached` (Story 40-1) over the PhaseGate track and the `isMastered` count of `audio_spoken` rows; `threshold` is `GATE_THRESHOLDS.PIVOT_MASTERED_SPOKEN_MIN`. A guest gets the empty status and no read.
  - `ROUTE_PATTERNS.progressionPivotStatus` in `packages/shared-constants` (JS, `.d.ts`, parity test) and the OpenAPI path with its 200 and 500 entries. The route count in the OpenAPI description and the two contract tests moves from 74 to 75.
  - `PIVOT_SIGNAL` is bound to `createPivotSignal(...)` over the same status. The token and the `PivotSignal` shape are unchanged, so `ReadersService` is unchanged.
  - `StudyQueueService` takes a pivot source and passes `pivoted` to the composer for a signed-in learner; a guest is never pivoted and the source is not read.
  - `ActivityService.countRevealTapsSince` is the only new activity read (a count of `pinyin_reveal_logged` since an instant). It is a read on the write service; the write path is unchanged.
  - Scheduler test: an unchanged learner keeps the same `pivoted` and `masteredSpoken` across 120 simulated days (fake timers).
- Not done / limitations:
  - **Reader tokens opened (dependencyRatio denominator) is not recorded anywhere.** No activity event, table or counter counts reader token opens, so `dependencyRatio` is always `null`. Closing this needs a recorded source (for example a new taxonomy member or an aggregated counter), which is an Epic 32 seam decision. Escalated to the owner and the Architect; not decided here.
  - **Wrong IME candidates are not recorded per attempt.** `TypingVerifyService` (Story 40-3) writes `again` onto the `digital_recognition` SRS row and does not persist the candidate string or its Pinyin syllable, so `homophoneClusters` is always `0`. The grouping function (`countHomophoneClusters`) is in place and tested; only its input is missing. Same escalation.
  - `dependencyRatio` is `null` (not `undefined`) in the JSON, which the empty state renders. The binding text's "undefined" maps to the absent key in JSON, and the AC names `null`.
  - The pivot status is built in place in three modules (progression, readers, study) because `ProgressionModule` imports `ReadersModule`, so one module cannot import the other's provider. The repositories are stateless, so the three instances behave identically.
  - A signed-in study-queue request now also reads the PhaseGate track and the `audio_spoken` evidence (one extra read per request).
