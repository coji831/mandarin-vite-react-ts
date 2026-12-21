---
purpose: "Epic 45 close record — FSRS Deep Modeling: `@mandarin/srs-core` (pinned ts-fsrs 5.4.1, FE+BE parity), UserSrsParams, scheduler swap off interval-doubling, per-user fitting job (T2.1 + T2.2). Closed completed-with-gaps; no UI."
status: completed-with-gaps
last-verified: 2026-12-21
type: planning
---

# Epic 45: FSRS Deep Modeling — `srs-core` + Fitting (T2.1 + T2.2)

**Status:** completed-with-gaps

Binding text: [`docs/planning/epics/epic-45.md`](../../planning/epics/epic-45.md) (wins on conflict; its `epic-status` is flipped to `completed-with-gaps` at close, the only edit made to it). Roadmap: [Epic Plan 25-49](../../planning/epics-25-49.md). Readiness: `npm run epic:ready -- 45` reports READY (dependencies 27 and 32 both `completed`, checked 2026-12-21).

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
- **`intervalDays` semantics** (2026-12-21): `intervalDays` equals FSRS `scheduled_days` (the 45-04 behaviour), so it can be 0 on a learning step. Readers treat 0 as a real value (`??` not `||` on the review-item read sites; `currentDelay` keeps the 0). Resolves named gap 7.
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

| #     | Story                                 | Status      | Commit                             |
| ----- | ------------------------------------- | ----------- | ---------------------------------- |
| 45-01 | `srs-core` package + `UserSrsParams`  | in-progress | `e6e09007`                         |
| 45-02 | Parity fixtures and the Tier 2 gate   | completed   | `fd52ae6a`                         |
| 45-03 | `UserSrsParams` repository + fallback | completed   | `e3829976`                         |
| 45-04 | Scheduler swap (`recordRating`)       | completed   | `d7eba93c`, `6ab8d4d9`             |
| 45-05 | Fitting job                           | in-progress | `50ace8bb`, `8f9de979`, `dd54d7db` |
| 45-06 | Guest SRS in `guestReviewSource`      | completed   | `8e37ab82`, `87a0ba13`             |
| 45-07 | Close verification artifact           | completed   | this close commit                  |

Story docs: [45-01](story-45-01-srs-core-and-params.md), [45-02](story-45-02-parity-fixtures.md), [45-03](story-45-03-user-srs-params-repo.md), [45-04](story-45-04-scheduler-swap.md), [45-05](story-45-05-fitting-job.md), [45-06](story-45-06-guest-srs.md), [45-07](story-45-07-close-verification.md).

## Acceptance criteria

AC1–AC5 are the binding text in `docs/planning/epics/epic-45.md`, unchanged. Each box is ticked at close only if delivered and verified; an undelivered AC stays unticked and the epic closes `completed-with-gaps`.

- [ ] 1. Pkg: `srs-core` pins ts-fsrs v5.4.1; exposes `repeat/next/get_retrievability/rollback`; consumed by FE + BE. Verify: package.json pins `"ts-fsrs": "5.4.1"` with no range character; story 45-01 unit tests; grep shows both FE and BE import `@mandarin/srs-core`. Held open: the export is `getRetrievability`, and the owner's acknowledgement of that naming is gap 8.
- [x] 2. Pkg: T16 parity — identical fixtures produce identical output on FE + BE (CI on every `srs-core` bump). Verify: story 45-02 suite passes in both workspaces; the new gate row runs in CI. Local gate 22 run only; a GitHub CI run is not observed (gap 9).
- [ ] 3. BE: `UserSrsParams` (`fsrsVersion`, `requestRetention`) persisted + read on schedule. Verify: story 45-03 repository tests, including the default-fallback and bad-row cases. Mock-verified only; the persistence proof waits on the scratch-DB apply (gap 3).
- [x] 4. BE: FSRS scheduling replaces interval-doubling on `SrsCardState` (4-state); lapses tracked (T19). Verify: story 45-04 tests; no `intervalDays * 2` or `* 3` remains in `ReviewService.recordRating`.
- [ ] 5. BE: fitting job consumes `review_rating` events (32) + runs the optimizer binding; params persisted per user. Verify: story 45-05 tests with fixture events; a `source = 'fitted'` row after a run over the floor. Mock-verified only; the DB proof waits on the scratch-DB apply (gap 3).

## Deferrals

- IRT/HLR adaptive difficulty (T2.3) -> not v1.
- Leech modeling beyond the v0 rule (T2.4) -> not v1.
- FSRS-7 thin fork (T11) -> not v1 (reserved; product-required only).
- AI-side fine-tuning (A35, old numbering) -> not v1 (deferred with the dropped eval-harness epic).

## Verification (at close)

Run on 2026-12-21 on `epic-45-fsrs-deep-modeling` at `6ab8d4d9` plus this close commit. Node v20.19.4 (the root `engines` field says `>=24`; see the named gaps). Raw output is not committed.

| Gate                         | Command                                                                                                                               | Result                                                                                                                                                                                                                                                                                                                                             |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 6                            | `npm run test:full --workspace=@mandarin/backend`                                                                                     | exit 0; 286 files, 3012 tests passed                                                                                                                                                                                                                                                                                                               |
| 6                            | `npm run test:full --workspace=@mandarin/frontend`                                                                                    | exit 0; 270 files, 2120 tests passed (jsdom; the storybook project was not run)                                                                                                                                                                                                                                                                    |
| 22                           | `npm run test:parity`                                                                                                                 | exit 0; srs-core fixtures 7 cases over 4 parameter sets; backend 8 of 8, frontend 8 of 8                                                                                                                                                                                                                                                           |
| 13                           | `npm run check:doc-links`                                                                                                             | exit 0; 127 unresolved links, all pinned in the baseline; 0 new, 0 stale                                                                                                                                                                                                                                                                           |
| 13                           | `npm run check:system-map` (after `generate:system-map`)                                                                              | exit 0                                                                                                                                                                                                                                                                                                                                             |
| 15                           | `npm run check:spine-parity`                                                                                                          | exit 0; 92 canonical, 2 override, 48 domain, 0 generic, 0 deprecated                                                                                                                                                                                                                                                                               |
| 20                           | `npm run check:closure`                                                                                                               | exit 0; 0 dangling, 0 cycles                                                                                                                                                                                                                                                                                                                       |
| 21                           | `npm run check:commit-message`                                                                                                        | exit 0 before the close commit; gate 21 reads history, so re-run after it lands                                                                                                                                                                                                                                                                    |
| 11                           | `frontend-audit` skill                                                                                                                | PASS 2026-12-21: 0 high, 0 medium, 2 low. Scope: guestReviewSource.ts, its test, apps/frontend/README.md. Part 1 (UI) not applicable: no rendered change. Low: guestReviewSource.ts:74-75 non-null `as Card` casts; :142 and :174 `as ReviewItemType` casts. Tests: 2 files, 18 passed.                                                            |
| 12                           | `backend-audit` skill                                                                                                                 | PASS 2026-12-21: 0 high, 1 medium, 0 low. Scope: review and activity modules, migrations 20261221120000 and 20261221130000. Medium: SrsFittingService.ts:39 has no caller in apps/backend/src (fitting job not scheduled or wired). Migrations additive, no drops. All review endpoints requireAuth; no optionalAuth. Tests: 30 files, 330 passed. |
| 7, 8, 10, 14, 16, 17, 18, 19 | story storybook, `design:lint`, backend `typecheck`, design parity, class catalog, rule budget, solar parity, content seed validation | NOT RUN in this close                                                                                                                                                                                                                                                                                                                              |
| epic                         | `npm run epic:close`                                                                                                                  | 10 findings. Two are this epic's (gates 11 and 12, above). Eight are on epics 37 to 43 (owner-ack lines, and epic 40 gate 11); they are not this epic's and were left unchanged                                                                                                                                                                    |

Gate 1 (format) and the epic's Tier 1 rows are not part of this close record; the docs edited here were checked with the repo's prettier configuration.

**Gap-work update (2026-12-21, after `164254ce`).** The table above is the close-time record and is not re-measured here. No test suite was re-run in this update. Gate 1 was run on the touched doc (`prettier --check`), and its result is recorded in the commit report, not as a new row.

## Surface table

| Surface                                             | State                                                                                                                                           |
| --------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `docs/architecture.md`                              | Updated: Review line now names FSRS via `@mandarin/srs-core` (the interval-doubling claim was stale); `srs-core/` added to the packages tree    |
| `README.md` (root)                                  | Verified current; SRS line names no engine                                                                                                      |
| `apps/backend/README.md`                            | Verified current: `GET /v1/review/items` matches the controller `@Get("items")` and `ROUTE_PATTERNS.reviewItems`                                |
| `apps/frontend/README.md`                           | Stale, not edited in this update: still says the hook does not call the guest source; `useReview.ts` now does (`87a0ba13`). Open item           |
| `docs/knowledge-base/`                              | Not changed; the spaced-repetition articles are conceptual and name no live engine                                                              |
| `docs/guides/`                                      | Verified: no interval-doubling or live-engine claim found                                                                                       |
| `docs/coverage.md`, `docs/README.md`                | Generated; regenerated by `npm run generate:system-map` in this commit                                                                          |
| Epic 45 README and story docs                       | Updated: statuses, AC boxes, commit SHAs, this record; gap-work refresh 2026-12-21 (story 45-06 already `completed`, 45-05 stays `in-progress`) |
| `docs/epics/epic-45/verification-artifact-45-07.md` | New: the parity and gate record for story 45-07                                                                                                 |
| `docs/planning/epics/epic-45.md`                    | Binding text: `epic-status` flipped to `completed-with-gaps`; nothing else edited                                                               |
| `docs/planning/epics-25-49.md`                      | Roadmap row 45 set to `completed-with-gaps`                                                                                                     |
| `.claude/rules/`                                    | Not changed                                                                                                                                     |

Premise corrections above record line numbers as checked on 2026-12-21 at planning; they are kept as the plan-time record and are not re-derived.

## Named gaps (not claimed as met)

1. **UI wiring, guest path: closed in `87a0ba13`.** `useReview.ts` calls `recordGuestRating(item.id, rating)` for guests, covered by `useReview.guest.test.tsx`. No browser run. The statement in `apps/frontend/README.md` that the hook does not call it is stale (see the surface table).
2. **Story 45-05 AC5, Linux binding load: open.** The Windows `win32-x64` load is verified. A `binding-linux` job was added in `dd54d7db` (`.github/workflows/ci.yml`, script `apps/backend/scripts/verify/binding-load-check.cjs`) for glibc on `ubuntu-latest` and musl on `node:24-alpine`. It has not been observed on a GitHub runner, and it is informational: it is not in the `ci` verdict's needs list. Story 45-05 stays `in-progress`.
3. **Migrations not applied (owner-gated ops item).** `20261221120000_add_user_srs_params` (45-01) and `20261221130000_add_user_srs_fit_state` (45-05) are not applied to any database. Applying them to a scratch database needs owner approval. `prisma migrate dev` was blocked on the Neon development database by drift on `20261220130000_add_path_transition_bridge`. Story 45-01 AC4 stays open and 45-01 stays `in-progress`. AC3 and AC5 persistence is mock-verified until this runs.
4. **Real-DB rollback test: written, not run against a database.** `apps/backend/tests/integration/review-rating-rollback.test.ts` was added in `a58773a1` and gated on `TEST_DATABASE_URL` in `05d4dc80`, so it skips by default. The same-transaction `review_rating` write (`6ab8d4d9`, which predates the `ddc51b5a` close record) is covered by mocked unit tests. KF-007 in `known-failures.md` is unchanged.
5. **Fitting batch driver: driver closed in `8f9de979`, scheduling open.** `apps/backend/scripts/dev/fit-srs-params.ts` (`npm run script:fit-srs-params`) selects users at the review floor and calls `SrsFittingService.fitUserIfDue`. Nothing schedules it: the backend-audit medium (no caller in `apps/backend/src`) still stands. Ops prerequisite: run with `NODE_ENV=production` and `DATABASE_URL` set explicitly, because the shared config can load the root `.env.local` otherwise (a pre-existing behaviour, recorded in `164254ce`). Not yet run against a database.
6. **Node runtime.** Tests ran on Node 20.19.4; the repo declares `>=24`. Node 24 is verified only through CI, and no CI run for this epic's jobs has been observed.
7. **Pivot-owner decision: open.** The epic 35 `audio_spoken` mastery predicate now reads FSRS stability. Under default parameters a first `good` or `again` on a new card schedules 0 days (learning steps of about 1 and 10 minutes), and a first `easy` schedules 8 days (was 3). The pivot owner has not yet decided on the predicate.
8. **Name of `get_retrievability`: owner acknowledgement open.** AC1 names `get_retrievability`; the export is `getRetrievability` (camelCase, the repo's TypeScript convention, story 45-01). AC1 is unticked until the owner acknowledges the naming.
9. **CI parity run not observed.** The gate 22 step is wired in `.github/workflows/ci.yml`; a GitHub runner run was not observed. The browser (storybook) leg of the parity suite was not run.
10. **Design-audit count drift: re-measure needed.** The KF-006 counts in `known-failures.md` are not re-measured by this update.
11. **Three type errors in `scripts/enrich`: pre-existing, triage needed.** Not re-measured by this update.
12. **`intervalDays` semantics: decided.** `intervalDays` is the FSRS scheduled days and can be 0 on a learning step; `RecognitionProjection.ts:50` (`currentDelay`) and the review-item read sites handle 0 as a real value. Unit tests cover the zero case (`88f43c65`). See the decision above (2026-12-21).

## Design note (UI epics only)

UI: none. This epic adds an engine package, a Prisma model and backend jobs, with no user-facing surface (the binding text's `UI scope: UI: none`). The uiux-designer link is skipped because there is no component set or state list to specify. Any future learner-facing retention control is a separate epic and gets its own design note.

---

Back to the index: [Epic Plan 25-49](../../planning/epics-25-49.md)
