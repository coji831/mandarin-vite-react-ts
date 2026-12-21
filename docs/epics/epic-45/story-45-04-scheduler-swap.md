---
purpose: "Story 45-04 — replace the interval-doubling in ReviewService.recordRating with srs-core.next; write lapses; map existing Review cards by interval-as-stability; keep the same-transaction review_rating write; no silent doubling fallback"
status: completed
last-verified: 2026-12-21
type: planning
---

# Story 45-04: Scheduler swap

**Status:** completed

## Requirement

**As a** learner, **I want** my review intervals to come from FSRS rather than doubling, **so that** scheduling follows my memory model and lapses are tracked.

Context: the doubling is at `apps/backend/src/modules/review/services/ReviewService.ts:696` (switch), cap `MAX_INTERVAL` at `:44`, write at `:724–741`. Not `:439` as the binding text says.

### Acceptance criteria

- [ ] `recordRating` calls `srs-core.next` with the 45-03 params and the server `now`; the `intervalDays * 2` and `* 3` branches and `MAX_INTERVAL` are removed. Verify: grep finds neither; unit tests cover again/good/easy.
- [ ] `lapses` is written from ts-fsrs `Card.lapses` on each rating. Verify: a lapse test increments the column.
- [ ] Existing `Review` cards map as interval-as-stability: stability = `intervalDays`, difficulty 5, due unchanged. Verify: migration or first-touch test on a seeded legacy row.
- [ ] The `review_rating` activity event is still written in the same transaction as the `SrsCardState` upsert, unchanged in shape. Verify: the existing epic 32 tests still pass.
- [ ] No silent fallback to doubling: a `srs-core` failure throws and is surfaced, not replaced by the old arithmetic. Verify: a test forces a throw and asserts the rating is not persisted.

### Rules

- `decision: recommendation taken, 2026-12-21` — interval-as-stability for existing cards.
- `decision: recommendation taken, 2026-12-21` — keep the three shipped buttons (`again|good|easy`); never emit `Hard`.
- ts-fsrs `Card.reps` has no column; its mapping is decided in this story, not assumed here.

## Verification

| Command                                                                                  | Result                                                                             |
| ---------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `npx vitest run src/nest/guards/__tests__/optional-auth-coverage.test.ts` (apps/backend) | 11 passed / 11 (after adding the two 45-03 rows)                                   |
| `npx vitest run src/modules/review` (apps/backend)                                       | 15 files, 199 tests passed                                                         |
| `npx vitest run` (apps/backend, full suite)                                              | 284 files, 2988 tests passed, 0 failed                                             |
| `npm run typecheck --workspace=@mandarin/backend`                                        | exit 0                                                                             |
| `npm run test:parity`                                                                    | exit 0; srs-core parity 8 passed (backend project) and 8 passed (frontend project) |
| `npm run format:check`                                                                   | exit 0, all matched files use Prettier code style                                  |
| `npm run lint`                                                                           | exit 0, 0 errors, 32 warnings (all in frontend files outside this story)           |
| `npm run build`                                                                          | exit 0                                                                             |
| `npm run check:commit-message`                                                           | exit 0 (pre-commit range; re-run after the commit lands)                           |

## Status

- Commits: one story commit on `epic-45-fsrs-deep-modeling` (`feat(epic-45): swap interval doubling for srs-core scheduling (45-04)`).
- Landed: `recordRating` calls `srs-core.next` with the 45-03 params and server `now`; the `* 2` / `* 3` doubling and `MAX_INTERVAL` are removed; `lapses` is written from the ts-fsrs card; legacy `Review` rows map as interval-as-stability (difficulty 5); the `review_rating` event keeps its shape; a `srs-core` failure throws and persists nothing; `Hard` is never emitted.
- Behaviour change to review: a first `good` or `again` on a new card now yields `intervalDays` 0 (srs-core learning steps: due 10 minutes and 1 minute out), where the doubling gave 2 days and 1 day. A first `easy` yields 8 days (was 3). The new-card test covers `easy` only.
- Mastery arithmetic change to review: the epic 35 `audio_spoken` mastery predicate now reads FSRS stability instead of doubled intervals. Under default parameters a run of `easy` ratings gives stability 8.30, 18.01, 26.82 days (was 3, 9, 27), so the 21-day threshold is crossed on the third UTC day as before, but the path differs; a lapse lowers stability rather than resetting it to 0. `mastery-seam.test.ts` was rewritten to the FSRS values. The pivot owner should review that predicate before epic 45 closes.
- Optional-auth inventory: `UserSrsParamsRepository.ts#findParams` and `#requireUserId` were added as reviewed `guest-safe-no-user-scope` rows. `requireUserId` moved above the class so the inventory scanner binds its declaration rather than its call sites.
- Not done / limitations: the integration (DB-backed) project was not run here; KF-007 in `known-failures.md` covers that gap.
