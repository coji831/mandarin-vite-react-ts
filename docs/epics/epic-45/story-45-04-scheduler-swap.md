---
purpose: "Story 45-04 — replace the interval-doubling in ReviewService.recordRating with srs-core.next; write lapses; map existing Review cards by interval-as-stability; keep the same-transaction review_rating write; no silent doubling fallback"
status: planned
last-verified: 2026-12-21
type: planning
---

# Story 45-04: Scheduler swap

**Status:** planned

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

| Command | Result  |
| ------- | ------- |
| not run | planned |

## Status

- Commits: none yet.
- Not done / limitations: all of it; the story has not started.
