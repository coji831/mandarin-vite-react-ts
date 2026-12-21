---
purpose: "Epic 45 pack — FSRS Deep Modeling: `@mandarin/srs-core` (pinned ts-fsrs 5.4.1, FE+BE parity), UserSrsParams, scheduler swap off interval-doubling, per-user fitting job (T2.1 + T2.2). Planned; no UI."
status: planned
last-verified: 2026-12-21
type: planning
---

# Epic 45: FSRS Deep Modeling — `srs-core` + Fitting (T2.1 + T2.2)

**Status:** planned

Binding text: [`docs/planning/epics/epic-45.md`](../../planning/epics/epic-45.md) (wins on conflict; `epic-status` there stays `planned`). Roadmap: [Epic Plan 25-49](../../planning/epics-25-49.md). Readiness: `npm run epic:ready -- 45` reports READY (dependencies 27 and 32 both `completed`, checked 2026-12-21).

## Goal

Stand up one shared FSRS engine, `@mandarin/srs-core`, wrapping a pinned `ts-fsrs` 5.4.1 (FSRS-6, MIT), consumed by the frontend guest review source and by the backend. Prove FE and BE produce identical output with a parity suite. Then replace the live interval-doubling in `ReviewService.recordRating` with `srs-core`, persist per-user parameters in `UserSrsParams`, and fit those parameters from `review_rating` events once enough reviews exist. Why now: epic 27 shipped the `SrsCardState` write path and epic 32 shipped the `review_rating` events that fitting needs; both are completed.

## Scope

**In:**

- M1 (T2.1): `packages/srs-core` (`@mandarin/srs-core`, pure TypeScript, pinned `ts-fsrs` 5.4.1 exact, no caret). Exposes `repeat`, `next`, `get_retrievability`, `rollback`, takes an explicit `now`, validates `requestRetention` to 0.85–0.90 and throws a typed error outside it. `UserSrsParams` Prisma model plus an additive migration. A parity suite of fixed fixtures run by BE and FE with exact equality, registered as a Tier 2 gate row via `add-a-gate`.
- M1 scheduler swap: `ReviewService.recordRating` stops doubling and calls `srs-core.next`; `lapses` is written; the same-transaction `review_rating` write is kept.
- M2 (T2.2): backend fitting job via `@open-spaced-repetition/binding`, floor of about 400 reviews, run monthly or at a review-count doubling, validates 21 finite weights, persists `UserSrsParams` with `source = 'fitted'`.
- Guest path: `srs-core` in `guestReviewSource` (in-memory, default parameters, no persistence).
- Verification artifact with the parity evidence (story 45-07).

**Out:**

- IRT/HLR adaptive difficulty (T2.3) — not v1.
- Leech modeling beyond the v0 rule (T2.4) — not v1.
- FSRS-7 thin fork (T11) — not v1; only if product-required later.
- AI-side fine-tuning (A35, old numbering) — deferred with the dropped eval-harness epic; not the new epic 35 (Standard HSK Loop).
- Any user-facing surface, retention control or `Hard` button. The UI is none (see the design note).

**Edge cases:**

- **Guest:** `guestReviewSource` schedules in memory with `DEFAULT_PARAMS`, persists nothing (BM-1). The `useReview.ts` guest skip for `review_rating` stays.
- **Empty:** a learner with no `SrsCardState` rows gets the New state; no `UserSrsParams` row means default parameters.
- **Error:** a `UserSrsParams` row that fails validation falls back to defaults and logs a warning (story 45-03). `requestRetention` outside 0.85–0.90 raises `InvalidRetentionError`; it is never clamped silently. A failed fit leaves the previous params in place.
- **Loading:** the fitting job runs outside the request path; a schedule call never waits on a fit.
- **Offline:** guest scheduling needs no network. Fitting and the server params read are server-only.

**Decisions** (owner decisions taken on the recommendation, 2026-12-21, `decision: recommendation taken, 2026-12-21`):

- **Engine:** pure-TypeScript `srs-core` over the pinned `ts-fsrs` 5.4.1 (option A). Basis: binding text BR pre-answers; A34. Recorded in story 45-01.
- **Existing cards:** interval-as-stability for existing `Review` cards (stability = `intervalDays`, difficulty 5, due unchanged). Recorded in story 45-04.
- **Parity:** exact equality on same-engine fixtures. Recorded in story 45-02.
- **Defaults:** `requestRetention` 0.90; keep the three shipped buttons (`again|good|easy`) and never emit `Hard`; one shared default weight set, with a per-user `UserSrsParams` row written only after a fit or a retention change. Recorded in stories 45-01 and 45-03.
- **Binding-text corrections:** the pointers in `BR pre-answers` and the Boundary IN block (`ReviewService.ts:439`, `schema.prisma:422`, `schema.prisma:442`) are stale. The corrections below are recorded here as the recommendation. The binding file is not edited by this pack; its wording changes only after the owner acknowledges them.

**Premise corrections** (checked against the tree, 2026-12-21):

- The doubling lives at `apps/backend/src/modules/review/services/ReviewService.ts:696` (switch; `again` 1 d, `good` x2, `easy` x3, cap `MAX_INTERVAL` at `:44`); the write is `reviewRepository.upsert` at `:724–741`. Not `:439`.
- The `SrsState` enum is at `apps/backend/prisma/schema.prisma:458–463`. Not `:422`.
- `SrsCardState.lapses` is at `schema.prisma:478`. Not `:442`. It already exists.
- `SrsCardState.stabilityDays` already exists (added by epic 35); `difficulty`, `elapsedDays` and `scheduledDays` do not. Story 45-01 adds the three missing columns.
- `ActivityEvent` exists at `schema.prisma:1140`.
- Epic 32 is `completed` (`docs/planning/epics/epic-32.md` `epic-status: completed`), not planned.
- `ts-fsrs` and `@mandarin/srs-core` are not installed or declared in any `package.json`; `packages/` holds only `shared-constants`, `shared-types`, `shared-utils`.
- `UserSrsParams` does not exist yet.

## Seam contracts

- `@mandarin/srs-core` (new workspace package, `packages/srs-core`) — exports `repeat`, `next`, `get_retrievability`, `rollback` (the four names the epic lists; the call-site signatures are set in story 45-01), plus `DEFAULT_PARAMS` (one shared default weight set) and a typed `InvalidRetentionError` — consumed by `apps/backend` (`ReviewService`, fitting job, params repository) and `apps/frontend` (`guestReviewSource`).
- `UserSrsParams` (new Prisma model, proposed fields — the binding text names only `fsrsVersion` and `requestRetention`) — `userId`, `fsrsVersion`, `requestRetention` (0.85–0.90, default 0.90), the 21-element weight vector, `source` (`default` | `fitted`), `fittedAt`, `reviewCountAtFit` — read by the scheduler on every schedule call; written only by the fitting job or by a retention change.
- `SrsCardState` additive columns — `difficulty`, `elapsedDays`, `scheduledDays` (ts-fsrs `Card` fields). `stabilityDays` already exists (epic 35); `state` (4-state `SrsState`) and `lapses` already exist. See the premise corrections above.
- `review_rating` activity event — owned by epic 32 (completed). Epic 45 consumes it: the fitting job reads the events; the scheduler keeps writing it in the same transaction as the `SrsCardState` upsert.

## Stories

| #     | Story                                 | Status  | Commit |
| ----- | ------------------------------------- | ------- | ------ |
| 45-01 | `srs-core` package + `UserSrsParams`  | planned | —      |
| 45-02 | Parity fixtures and the Tier 2 gate   | planned | —      |
| 45-03 | `UserSrsParams` repository + fallback | planned | —      |
| 45-04 | Scheduler swap (`recordRating`)       | planned | —      |
| 45-05 | Fitting job                           | planned | —      |
| 45-06 | Guest SRS in `guestReviewSource`      | planned | —      |
| 45-07 | Close verification artifact           | planned | —      |

Story docs: [45-01](story-45-01-srs-core-and-params.md), [45-02](story-45-02-parity-fixtures.md), [45-03](story-45-03-user-srs-params-repo.md), [45-04](story-45-04-scheduler-swap.md), [45-05](story-45-05-fitting-job.md), [45-06](story-45-06-guest-srs.md), [45-07](story-45-07-close-verification.md).

## Acceptance criteria

AC1–AC5 are the binding text in `docs/planning/epics/epic-45.md`, unchanged. Each box is ticked at close only if delivered and verified; an undelivered AC stays unticked and the epic closes `completed-with-gaps`.

- [ ] 1. Pkg: `srs-core` pins ts-fsrs v5.4.1; exposes `repeat/next/get_retrievability/rollback`; consumed by FE + BE. Verify: package.json pins `"ts-fsrs": "5.4.1"` with no range character; story 45-01 unit tests; grep shows both FE and BE import `@mandarin/srs-core`.
- [ ] 2. Pkg: T16 parity — identical fixtures produce identical output on FE + BE (CI on every `srs-core` bump). Verify: story 45-02 suite passes in both workspaces; the new gate row runs in CI.
- [ ] 3. BE: `UserSrsParams` (`fsrsVersion`, `requestRetention`) persisted + read on schedule. Verify: story 45-03 repository tests, including the default-fallback and bad-row cases.
- [ ] 4. BE: FSRS scheduling replaces interval-doubling on `SrsCardState` (4-state); lapses tracked (T19). Verify: story 45-04 tests; no `intervalDays * 2` or `* 3` remains in `ReviewService.recordRating`.
- [ ] 5. BE: fitting job consumes `review_rating` events (32) + runs the optimizer binding; params persisted per user. Verify: story 45-05 tests with fixture events; a `source = 'fitted'` row after a run over the floor.

## Deferrals

- IRT/HLR adaptive difficulty (T2.3) -> not v1.
- Leech modeling beyond the v0 rule (T2.4) -> not v1.
- FSRS-7 thin fork (T11) -> not v1 (reserved; product-required only).
- AI-side fine-tuning (A35, old numbering) -> not v1 (deferred with the dropped eval-harness epic).

## Verification (at close)

| Gate   | Command              | Result            |
| ------ | -------------------- | ----------------- |
| Tier 2 | `quality-gates` 6-20 | not run (planned) |

## Design note (UI epics only)

UI: none. This epic adds an engine package, a Prisma model and backend jobs, with no user-facing surface (the binding text's `UI scope: UI: none`). The uiux-designer link is skipped because there is no component set or state list to specify. Any future learner-facing retention control is a separate epic and gets its own design note.

---

Back to the index: [Epic Plan 25-49](../../planning/epics-25-49.md)
