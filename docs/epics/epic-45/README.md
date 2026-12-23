---
purpose: "Epic 45 close record — FSRS Deep Modeling: `@mandarin/srs-core` (pinned ts-fsrs 5.4.1, FE+BE parity), UserSrsParams, scheduler swap off interval-doubling, per-user fitting job (T2.1 + T2.2). Closed completed on 2026-12-22; no UI; the Linux binding load moved out to ENH-45-LINUX; story 45-01 AC4 (clean-database migrate) moved out to ENH-45-MIGRATE-CLEAN-DB on 2026-12-23."
status: completed
last-verified: 2026-12-23
type: planning
---

# Epic 45: FSRS Deep Modeling — `srs-core` + Fitting (T2.1 + T2.2)

**Status:** completed (closed 2026-12-22; all five binding ACs met; story 45-01 AC4 moved out to ENH-45-MIGRATE-CLEAN-DB on 2026-12-23, see named gap 13)

Binding text: [`docs/planning/epics/epic-45.md`](../../planning/epics/epic-45.md) (wins on conflict; its `epic-status` is flipped to `completed` at close, the only edit made to it). Roadmap: [Epic Plan 25-49](../../planning/epics-25-49.md). Readiness: `npm run epic:ready -- 45` reports READY (dependencies 27 and 32 both `completed`, checked 2026-12-21).

## Goal

Stand up one shared FSRS engine, `@mandarin/srs-core`, wrapping a pinned `ts-fsrs` 5.4.1 (FSRS-6, MIT), consumed by the frontend guest review source and by the backend. Prove FE and BE produce identical output with a parity suite. Then replace the live interval-doubling in `ReviewService.recordRating` with `srs-core`, persist per-user parameters in `UserSrsParams`, and fit those parameters from `review_rating` events once enough reviews exist. Why now: epic 27 shipped the `SrsCardState` write path and epic 32 shipped the `review_rating` events that fitting needs; both are completed.

## Scope

**In:**

- M1 (T2.1): `packages/srs-core` (`@mandarin/srs-core`, pure TypeScript, pinned `ts-fsrs` 5.4.1 exact, no caret). Exposes `repeat`, `next`, `getRetrievability`, `rollback`, takes an explicit `now`, validates `requestRetention` to 0.85–0.90 and throws a typed error outside it. `UserSrsParams` Prisma model plus an additive migration. A parity suite of fixed fixtures run by BE and FE with exact equality, registered as a Tier 2 gate row (gate 22, `npm run test:parity`).
- M1 scheduler swap: `ReviewService.recordRating` stops doubling and calls `srs-core.next`; `lapses` is written; the same-transaction `review_rating` write is kept.
- M2 (T2.2): backend fitting job via `@open-spaced-repetition/binding`, floor of 2000 `review_rating` events (`MIN_REVIEWS_FOR_FIT`, `apps/backend/src/modules/review/services/srs-fitting.ts:15`), run monthly or at a review-count doubling, validates 21 finite weights, persists `UserSrsParams` with `source = 'fitted'`.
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
- **`intervalDays` semantics** (2026-12-21): `intervalDays` equals FSRS `scheduled_days` (the 45-04 behaviour), so it can be 0 on a learning step. Readers treat 0 as a real value (`??` not `||` on the review-item read sites; `currentDelay` keeps the 0). Resolves named gap 12.
- **Binding-text corrections:** the pointers in `BR pre-answers` and the Boundary IN block (`ReviewService.ts:439`, `schema.prisma:422`, `schema.prisma:442`) are stale. The corrections below are recorded here as the recommendation. The binding file is not edited by this pack; its wording changes only after the owner acknowledges them.
- **Owner decisions accepted, 2026-12-21** (each accepted by the owner on the instruction "close all open items"):
  - **Pivot predicate:** the `audio_spoken` mastery check reads FSRS stability; a first `good` or `again` on a new card schedules 0 days and a first `easy` schedules 8 days. Accepted and documented; no predicate change in epic 45. The pivot owner's sign-off is recorded as this acceptance (named gap 7).
  - **`getRetrievability` naming:** the export is `getRetrievability` (camelCase, the repo's TypeScript convention). Accepted; AC1 is ticked on the renamed export (named gap 8).
  - **Batch scheduling:** the fitting batch is the ops script `npm run script:fit-srs-params`, run with `NODE_ENV=production` and an explicit `DATABASE_URL`. Scheduling the batch is an ops responsibility, not an in-process timer (named gap 5).
  - **Migrations:** `20261221120000_add_user_srs_params` and `20261221130000_add_user_srs_fit_state` applied to the dev database on 2026-12-21 via `prisma migrate deploy` (status: up to date; 15 of 15 columns confirmed read-only). Re-confirmed on the Neon `test` branch on 2026-12-22 (`db:test:migrate`: 53 migrations found, no pending).
  - **Type errors in `scripts/enrich`:** fixed in `372e10de` (named gap 11).

**Owner decisions, close of 2026-12-22** (approved by the owner in the close-all proposal, with the adjustment that both closes ride in the epic 48 pack PR #98):

- **Close status.** Epic 45 closes `completed`, not `completed-with-gaps`: every binding AC (AC1 to AC5) is ticked, with the Linux binding load moved out to ENH-45-LINUX (see Moved-out records). This is the owner's rule that `completed` needs every binding AC ticked or moved out with a dated record.
- **Linux binding load moved out.** The `binding-linux` CI job was removed from CI (`293f8689`; its `needs` entry added in `a4412006` was removed with it). The Linux load is an enhancement, ENH-45-LINUX, not a 45 v1 gap. The check script `apps/backend/scripts/verify/binding-load-check.cjs` is kept. Story 45-05 AC5 and 45-G1 record the move.
- **Storybook browser leg and Node 24 CI: ticked on observed green runs.** Gate 22 and the browser leg were observed green on a GitHub runner (run IDs in the named gaps and in `docs/epics/epic-45/story-45-g2-node24-ci-parity.md`). No ENH-45-STORYBOOK-PARITY is needed.
- **Recommendation not applied:** none. The binding text of `epic-45.md` is changed only by the `epic-status` flip.

**Owner decision, 2026-12-23 (close-all direction, relayed by the coordinator):** the 2026-12-22 record's open question on story 45-01 AC4 is decided. The clean-database migrate leg moves out of the story's acceptance criteria with a dated record, as ENH-45-MIGRATE-CLEAN-DB, so that 45-01 and this epic can close. Rationale: an item not worth closing now moves out so an epic can close. Trigger to pick it up: before a new empty database or environment is provisioned. Story 45-01 is `completed` with three ACs ticked; the binding ACs are unchanged. Registry: [docs/planning/enhancements.md](../../planning/enhancements.md).

**Premise corrections** (checked against the tree, 2026-12-21):

- The doubling lived at `apps/backend/src/modules/review/services/ReviewService.ts:696` (switch; `again` 1 d, `good` x2, `easy` x3, cap `MAX_INTERVAL` at `:44`); the write was `reviewRepository.upsert` at `:724–741`. Not `:439`. Re-checked 2026-12-22: no `intervalDays * 2` or `* 3` remains in `apps/backend/src/modules/review`.
- The `SrsState` enum is at `apps/backend/prisma/schema.prisma:458–463`. Not `:422`.
- `SrsCardState.lapses` is at `schema.prisma:478`. Not `:442`. It already exists.
- `SrsCardState.stabilityDays` already exists (added by epic 35); `difficulty`, `elapsedDays` and `scheduledDays` did not. Story 45-01 adds the three missing columns.
- `ActivityEvent` exists at `schema.prisma:1140`.
- Epic 32 is `completed` (`docs/planning/epics/epic-32.md` `epic-status: completed`), not planned.
- `ts-fsrs` is pinned `"5.4.1"` (exact) in `packages/srs-core/package.json:22`. The fitting floor is 2000, not the 400 that story 45-05 still says in its AC1 text (see named gap 14).
- `UserSrsParams` exists after 45-01 (`e6e09007`).

## Seam contracts

- `@mandarin/srs-core` (new workspace package, `packages/srs-core`) — exports `repeat`, `next`, `getRetrievability`, `rollback` (the four names the epic lists; `get_retrievability` is exported as `getRetrievability`, named gap 8), plus `DEFAULT_PARAMS` (one shared default weight set) and a typed `InvalidRetentionError` — consumed by `apps/backend` (`ReviewService`, fitting job, params repository) and `apps/frontend` (`guestReviewSource`).
- `UserSrsParams` (new Prisma model, proposed fields — the binding text names only `fsrsVersion` and `requestRetention`) — `userId`, `fsrsVersion`, `requestRetention` (0.85–0.90, default 0.90), the 21-element weight vector, `source` (`default` | `fitted`), `fittedAt`, `reviewCountAtFit` — read by the scheduler on every schedule call; written only by the fitting job or by a retention change.
- `SrsCardState` additive columns — `difficulty`, `elapsedDays`, `scheduledDays` (ts-fsrs `Card` fields). `stabilityDays` already exists (epic 35); `state` (4-state `SrsState`) and `lapses` already exist. See the premise corrections above.
- `review_rating` activity event — owned by epic 32 (completed). Epic 45 consumes it: the fitting job reads the events; the scheduler keeps writing it in the same transaction as the `SrsCardState` upsert.

## Stories

| #     | Story                                 | Status    | Commit                                                              |
| ----- | ------------------------------------- | --------- | ------------------------------------------------------------------- |
| 45-01 | `srs-core` package + `UserSrsParams`  | completed | `e6e09007` (AC4 moved out to ENH-45-MIGRATE-CLEAN-DB, named gap 13) |
| 45-02 | Parity fixtures and the Tier 2 gate   | completed | `fd52ae6a`                                                          |
| 45-03 | `UserSrsParams` repository + fallback | completed | `e3829976`                                                          |
| 45-04 | Scheduler swap (`recordRating`)       | completed | `d7eba93c`, `6ab8d4d9`                                              |
| 45-05 | Fitting job                           | completed | `50ace8bb`, `8f9de979`, `dd54d7db` (AC5 moved out to ENH-45-LINUX)  |
| 45-06 | Guest SRS in `guestReviewSource`      | completed | `8e37ab82`, `87a0ba13`                                              |
| 45-07 | Close verification artifact           | completed | the 2026-12-22 close commit (this record)                           |

Story docs: [45-01](story-45-01-srs-core-and-params.md), [45-02](story-45-02-parity-fixtures.md), [45-03](story-45-03-user-srs-params-repo.md), [45-04](story-45-04-scheduler-swap.md), [45-05](story-45-05-fitting-job.md), [45-06](story-45-06-guest-srs.md), [45-07](story-45-07-close-verification.md).

Gap stories (2026-12-22): [45-G1](story-45-g1-binding-linux-ci.md) deferred (named gap 2, moved to ENH-45-LINUX), [45-G2](story-45-g2-node24-ci-parity.md) completed (named gaps 6 and 9), [45-G3](story-45-g3-db-integration-tests.md) completed (named gap 4, AC3), [45-G4](story-45-g4-fitting-run.md) completed (named gap 5, AC5). Their ids carry a letter, so the numeric story-name pattern in `scripts/epic-close.mjs` does not read them.

## Acceptance criteria

AC1–AC5 are the binding text in `docs/planning/epics/epic-45.md`, unchanged. Each box is ticked at close only if delivered and verified; a box moved out carries a dated record beside it.

- [x] 1. Pkg: `srs-core` pins ts-fsrs v5.4.1; exposes `repeat/next/get_retrievability/rollback`; consumed by FE + BE. Verify: package.json pins `"ts-fsrs": "5.4.1"` with no range character; story 45-01 unit tests (16 of 16); grep shows both FE and BE import `@mandarin/srs-core`. Ticked 2026-12-21 on the renamed export `getRetrievability` (checked: `packages/srs-core/src/scheduler.ts`), accepted by the owner (named gap 8).
- [x] 2. Pkg: T16 parity — identical fixtures produce identical output on FE + BE (CI on every `srs-core` bump). Verify: gate 22 (`npm run test:parity`) passes in both workspaces (backend 8 of 8, frontend 8 of 8). The gate runs in the CI `test` job as the "Parity gate (srs-core, gate 22)" step; the green CI run on Node 24 is `51105232503` (head `f8572320`, `pull_request`, success). Owner decision 2026-12-22: gate 22 proves this AC.
- [x] 3. BE: `UserSrsParams` (`fsrsVersion`, `requestRetention`) persisted + read on schedule. Verify: story 45-03 repository tests; row-level round trip on the Neon `test` branch, `srs-params-persistence.test.ts` 4 of 4 executed, 0 skipped (2026-12-22, story 45-G3).
- [x] 4. BE: FSRS scheduling replaces interval-doubling on `SrsCardState` (4-state); lapses tracked (T19). Verify: story 45-04 tests; no `intervalDays * 2` or `* 3` remains in `ReviewService.recordRating` (re-checked 2026-12-22).
- [x] 5. BE: fitting job consumes `review_rating` events (32) + runs the optimizer binding; params persisted per user. Verify: story 45-05 unit tests with fixture events; a `source = 'fitted'` row after a run over the floor, observed on the Neon `test` branch 2026-12-22 (story 45-G4: fixture user `srs-fit-fixture-user`, 2400 `review_rating` events, batch `fitted 1, failed 0`, `UserSrsParams` row with `source = 'fitted'` and `reviewCountAtFit = 2400`). The Linux binding load that story 45-05 also named is moved out to ENH-45-LINUX (owner decision, 2026-12-22); it is not part of this binding AC.

## Moved-out records

Each moved-out id is registered in [docs/planning/enhancements.md](../../planning/enhancements.md), with its origin, decision date and trigger.

- **ENH-45-LINUX — Linux binding load observed in CI.** Moved out of story 45-05 AC5 and of the 45 gap list (gap 2). Dated 2026-12-22, by owner decision recorded in story [45-G1](story-45-g1-binding-linux-ci.md). What moved: the `binding-linux` job observed green on `ubuntu-latest` (glibc) and `node:24-alpine` (musl), and its use as a `ci` verdict gate. The job was added in `dd54d7db` and gated in `a4412006`; it was removed from `.github/workflows/ci.yml` in `293f8689`. Kept in the tree: the check script `apps/backend/scripts/verify/binding-load-check.cjs`. Re-entry: pick up ENH-45-LINUX as an enhancement. Epic 45 does not own it after this close.
- **ENH-45-MIGRATE-CLEAN-DB — clean-database migrate leg of story 45-01 AC4.** Moved out of story 45-01 AC4 (`prisma migrate` on a clean database and on the existing one) by owner decision, 2026-12-23, under the close-all direction: an item not worth closing now moves out so the epic can close. What moved: the clean-database leg only. The existing-database leg is evidenced (dev 2026-12-21; Neon `test` branch 2026-12-22, no pending migrations). Re-entry: `npm run db:migrate:deploy` in `apps/backend` against a scratch database, before a new empty environment is provisioned. Recorded in [docs/planning/enhancements.md](../../planning/enhancements.md). Named gap 13.

## Deferrals

- IRT/HLR adaptive difficulty (T2.3) -> not v1.
- Leech modeling beyond the v0 rule (T2.4) -> not v1.
- FSRS-7 thin fork (T11) -> not v1 (reserved; product-required only).
- AI-side fine-tuning (A35, old numbering) -> not v1 (deferred with the dropped eval-harness epic).

## Verification

### Epic 48 close re-run, 2026-12-23 (HEAD `fdb51e48`)

Epic 45 closure is part of epic 48 (owner direction, 2026-12-23). The epic 48 Tier 2 run at `fdb51e48` is recorded in [`docs/epics/epic-48/evidence/tier2-run.md`](../epic-48/evidence/tier2-run.md): gate 22 (`npm run test:parity`) PASS at backend 8 of 8 and frontend 8 of 8, and gate 2 and gate 5 PASS. Binding ACs 1 to 5 are unchanged and ticked by the 2026-12-22 record below. Story 45-01 AC4 stays moved out to ENH-45-MIGRATE-CLEAN-DB, and story 45-G1 stays deferred with its three ACs moved out to ENH-45-LINUX (see Moved-out records).

### Close verification, 2026-12-22

Run on the epic 48 branch `epic-48-release-readiness` (HEAD `21078447` before the close commit). The close-time table below is the 2026-12-21 record and is kept as history.

| Evidence                         | Command or run                                                                                          | Result                                                                                                                                                                                                 |
| -------------------------------- | ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Gate 22 on Node 24, CI           | CI Quality Gates run `51105232503` (head `f8572320`, `pull_request`)                                    | success; step "Parity gate (srs-core, gate 22)" success                                                                                                                                                |
| Browser leg (storybook), CI      | Storybook Checks run `51105229174` (head `f8572320`, `workflow_dispatch`)                               | success; step "Run npm run test-storybook --workspace=@mandarin/frontend" success. Not a PR-triggered run: `storybook-checks.yml` is dispatch-only (parked 2026-12-12)                                 |
| CI on the current head           | CI Quality Gates run `51114583139` (head `21078447`)                                                    | conclusion `success` (`gh run view 51114583139 --json conclusion`, re-checked 2026-12-23; recorded as in progress at the 2026-12-22 close). The 45 record does not depend on this run for its AC ticks |
| Real-DB integration, SRS params  | `npx vitest run --config vitest.integration.config.ts tests/integration/srs-params-persistence.test.ts` | 4 of 4 executed, 0 skipped (Neon `test` branch, `TEST_DATABASE_URL`)                                                                                                                                   |
| Real-DB integration, rollback    | `tests/integration/review-rating-rollback.test.ts`                                                      | 1 of 1 executed, 0 skipped (Neon `test` branch)                                                                                                                                                        |
| Fitting batch on the test branch | `npm run db:test:run -- scripts/dev/fit-srs-params.ts` (story 45-G4)                                    | `fitted 1, failed 0`; one `source = 'fitted'` row, `reviewCountAtFit` 2400                                                                                                                             |
| Migrations on the test branch    | `npm run db:test:migrate` (apps/backend)                                                                | 53 migrations found, no pending                                                                                                                                                                        |

### Tier 2 run, 2026-12-23

Same close run as the epic 47 record: branch `epic-48-release-readiness`, HEAD `b8285a8a` before the close commit. The results are as reported by that run; the docs run recorded them and did not re-execute the Tier 2 suite. Gate 9 is parked (2026-12-13) and was not run.

| Check                    | Command                                                                                                     | Result (2026-12-23)                                                                                                                                 |
| ------------------------ | ----------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Format                   | `npm run format:check`                                                                                      | PASS                                                                                                                                                |
| Lint                     | `npm run lint`                                                                                              | PASS: 0 errors, 32 warnings                                                                                                                         |
| CSS lint                 | `npm run lint:css` (frontend workspace)                                                                     | PASS: 0 errors, 6 warnings                                                                                                                          |
| Build                    | `npm run build`                                                                                             | PASS                                                                                                                                                |
| Tests, changed scope     | `npm test` (changed scope, as named in the run)                                                             | PASS                                                                                                                                                |
| Full tests               | `npm run test:full`                                                                                         | PASS: backend 329 files / 3373 tests; frontend 290 files / 2241 tests; srs-core 1 file / 16 tests                                                   |
| Storybook                | `npm run test-storybook --workspace=@mandarin/frontend`                                                     | PASS: 64 files, 280 tests                                                                                                                           |
| Registry stories         | `npm run check:registry-stories`                                                                            | PASS: 43 components                                                                                                                                 |
| Module boundaries        | `npm run check:module-boundaries`                                                                           | PASS                                                                                                                                                |
| Page inventory           | `npm run check:page-inventory`                                                                              | PASS: 32 entries, 30 conform, 2 diverge (`/learn` and `/learn/basic`)                                                                               |
| Design lint              | `npm run design:lint`                                                                                       | PASS                                                                                                                                                |
| System map and doc links | `npm run check:system-map`; `npm run check:doc-links`                                                       | PASS (doc links: 127 current, 127 pinned baseline, 0 new, 0 stale)                                                                                  |
| Design parity            | `npm run check:design-parity`                                                                               | PASS: 45 pairs                                                                                                                                      |
| Spine parity             | `npm run check:spine-parity`                                                                                | PASS                                                                                                                                                |
| Class catalog            | `npm run check:class-catalog`                                                                               | PASS: 160                                                                                                                                           |
| Rule surface budget      | `npm run check:load`                                                                                        | PASS                                                                                                                                                |
| Solar parity             | `npm run check:solar-parity`                                                                                | PASS: 26 of 26                                                                                                                                      |
| Content seeds            | `npm run validate:radical-content`; `npm run validate:grammar-content`; `npm run validate:chengyu-content`  | PASS (grammar: 153 patterns)                                                                                                                        |
| Custom-property closure  | `npm run check:closure`                                                                                     | PASS: 150 declared, 0 dangling, 0 cycles                                                                                                            |
| Commit message           | `npm run check:commit-message`                                                                              | PASS                                                                                                                                                |
| Parity (gate 22)         | `npm run test:parity`                                                                                       | PASS                                                                                                                                                |
| Integration, TEST branch | `RUN_DB_WRITE_TESTS=1 npm run test:integration` (apps/backend; `TEST_DATABASE_URL`, the Neon `test` branch) | PASS: 45 files, 373 tests, 0 skipped                                                                                                                |
| Gate 9, design audit     | `npm run design-audit:foundation`                                                                           | NOT RUN: parked 2026-12-13                                                                                                                          |
| Gate 11, frontend audit  | `.claude/skills/frontend-audit/SKILL.md`                                                                    | N/A: no frontend code change on the branch; `git diff --name-only main...HEAD -- apps/frontend` lists one file, under `docs/` (measured 2026-12-23) |
| Gate 12, backend audit   | `.claude/skills/backend-audit/SKILL.md`                                                                     | PASS: 0 blocking; the audit record and its follow-ups are in the [epic 47 README](../epic-47/README.md#backend-audit-2026-12-23)                    |

### Surface and AC check, 2026-12-23

Manual epic-close check (step 4), grep on 2026-12-23. No AC was ticked in this run.

- `GET /v1/review/items`: `packages/shared-constants/src/index.js:33` (`reviewItems`) and `apps/backend/src/modules/review/nest/review-nest.controller.ts:128` (`@Get("items")`). Exists, matches.
- `@mandarin/srs-core`, pinned: `packages/srs-core/package.json:22` (`"ts-fsrs": "5.4.1"`, no range character); `packages/srs-core/src/scheduler.ts` exists.
- Fitting floor: `apps/backend/src/modules/review/services/srs-fitting.ts:15` (`MIN_REVIEWS_FOR_FIT = 2000`).
- Migrations: `apps/backend/prisma/migrations/20261221120000_add_user_srs_params` and `20261221130000_add_user_srs_fit_state` exist.
- Scripts: `npm run script:fit-srs-params` (apps/backend), `npm run db:test:run`, `npm run db:test:migrate` (apps/backend), `apps/backend/scripts/dev/fit-srs-params.ts`, `apps/backend/scripts/verify/binding-load-check.cjs` (kept for ENH-45-LINUX). All exist.
- Integration files: `apps/backend/tests/integration/srs-params-persistence.test.ts`, `apps/backend/tests/integration/review-rating-rollback.test.ts`. Both exist.
- `TEST_DATABASE_URL` (variable name only; no env file read): `apps/backend/tests/setup.ts` and `apps/backend/tests/integration/helpers/db.ts`.

AC ticks: AC1 to AC5 are ticked; each names evidence that exists in the tree above and in the story docs. No AC is reworded in this run.

### Close-time record, 2026-12-21

Run on 2026-12-21 at `6ab8d4d9` plus the close commit. Node v20.19.4 (the root `engines` field says `>=24`; the Node 24 result is the CI run above). Raw output is not committed.

| Gate                         | Command                                                                                                                               | Result                                                                                                                                                                                                                                                                                                                                                                                        |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 6                            | `npm run test:full --workspace=@mandarin/backend`                                                                                     | exit 0; 286 files, 3012 tests passed                                                                                                                                                                                                                                                                                                                                                          |
| 6                            | `npm run test:full --workspace=@mandarin/frontend`                                                                                    | exit 0; 270 files, 2120 tests passed (jsdom; the storybook project was not run in that record; see the 2026-12-22 storybook run above)                                                                                                                                                                                                                                                        |
| 22                           | `npm run test:parity`                                                                                                                 | exit 0; srs-core fixtures 7 cases over 4 parameter sets; backend 8 of 8, frontend 8 of 8                                                                                                                                                                                                                                                                                                      |
| 13                           | `npm run check:doc-links`                                                                                                             | exit 0; 127 unresolved links, all pinned in the baseline; 0 new, 0 stale                                                                                                                                                                                                                                                                                                                      |
| 13                           | `npm run check:system-map` (after `generate:system-map`)                                                                              | exit 0                                                                                                                                                                                                                                                                                                                                                                                        |
| 15                           | `npm run check:spine-parity`                                                                                                          | exit 0; 92 canonical, 2 override, 48 domain, 0 generic, 0 deprecated                                                                                                                                                                                                                                                                                                                          |
| 20                           | `npm run check:closure`                                                                                                               | exit 0; 0 dangling, 0 cycles                                                                                                                                                                                                                                                                                                                                                                  |
| 21                           | `npm run check:commit-message`                                                                                                        | exit 0 before the close commit; gate 21 reads history, so re-run after it lands                                                                                                                                                                                                                                                                                                               |
| 11                           | `frontend-audit` skill                                                                                                                | PASS 2026-12-21: 0 high, 0 medium, 2 low. Scope: guestReviewSource.ts, its test, apps/frontend/README.md. Part 1 (UI) not applicable: no rendered change. Low: guestReviewSource.ts:74-75 non-null `as Card` casts; :142 and :174 `as ReviewItemType` casts. Tests: 2 files, 18 passed.                                                                                                       |
| 12                           | `backend-audit` skill                                                                                                                 | PASS 2026-12-21: 0 high, 1 medium, 0 low. Scope: review and activity modules, migrations 20261221120000 and 20261221130000. Medium: SrsFittingService.ts:39 has no caller in apps/backend/src (fitting job not scheduled or wired). Accepted: scheduling is ops (named gap 5). Migrations additive, no drops. All review endpoints requireAuth; no optionalAuth. Tests: 30 files, 330 passed. |
| 7, 8, 10, 14, 16, 17, 18, 19 | story storybook, `design:lint`, backend `typecheck`, design parity, class catalog, rule budget, solar parity, content seed validation | NOT RUN in the 2026-12-21 close; the storybook leg is covered by the 2026-12-22 CI run above                                                                                                                                                                                                                                                                                                  |
| epic                         | `npm run epic:close`                                                                                                                  | 10 findings at 2026-12-21. Two are this epic's (gates 11 and 12, above, recorded PASS). Eight are on epics 37 to 43 and are not this epic's                                                                                                                                                                                                                                                   |

Gate 1 (format) and the epic's Tier 1 rows are not part of the 2026-12-21 record; the docs edited at close were checked with the repo's prettier configuration.

## Surface table

| Surface                                             | State                                                                                                                                                                                     |
| --------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `docs/architecture.md`                              | Updated 2026-12-21: Review line names FSRS via `@mandarin/srs-core` (the interval-doubling claim was stale); `srs-core/` added to the packages tree. Re-read 2026-12-22: no change needed |
| `README.md` (root)                                  | Verified current; SRS line names no engine                                                                                                                                                |
| `apps/backend/README.md`                            | Verified current: `GET /v1/review/items` matches the controller `@Get("items")` and `ROUTE_PATTERNS.reviewItems`                                                                          |
| `apps/frontend/README.md`                           | Verified current after `d6b0eba4`: names `useReview.ts` calling `recordGuestRating` for guests (`87a0ba13`)                                                                               |
| `docs/knowledge-base/`                              | Not changed; the spaced-repetition articles are conceptual and name no live engine                                                                                                        |
| `docs/guides/`                                      | Verified: no interval-doubling or live-engine claim found                                                                                                                                 |
| `docs/coverage.md`, `docs/README.md`                | Generated; regenerated by `npm run generate:system-map` in the close commit                                                                                                               |
| Epic 45 README and story docs                       | Updated at close 2026-12-22: statuses, AC boxes, commit IDs, run IDs, moved-out record ENH-45-LINUX                                                                                       |
| `docs/epics/epic-45/verification-artifact-45-07.md` | Updated 2026-12-22: the gates 11 and 12 line now points to this README; the parity record is unchanged                                                                                    |
| `docs/planning/epics/epic-45.md`                    | Binding text: `epic-status` flipped to `completed`; nothing else edited                                                                                                                   |
| `docs/planning/epics-25-49.md`                      | Roadmap row 45 set to `completed`                                                                                                                                                         |
| `.claude/rules/`                                    | Not changed                                                                                                                                                                               |

Premise corrections above record line numbers as checked on 2026-12-21 at planning; they are kept as the plan-time record and are not re-derived, except where marked re-checked on 2026-12-22.

## Named gaps

**Correction (2026-12-22, test database).** Where the 2026-12-21 record says `DATABASE_URL` for the integration run, the variable is `TEST_DATABASE_URL`: the Neon `test` branch, cloned from dev and disposable. `tests/setup.ts` copies it into `DATABASE_URL` for the run and refuses to run when the two are equal. Named gaps 3, 4 and 5 are closed by stories 45-G3 and 45-G4.

1. **UI wiring, guest path: closed in `87a0ba13`.** `useReview.ts` calls `recordGuestRating(item.id, rating)` for guests, covered by `useReview.guest.test.tsx`. No browser run. The stale statement in `apps/frontend/README.md` is corrected in `d6b0eba4`.
2. **Linux binding load: moved out to ENH-45-LINUX (2026-12-22, owner decision).** See Moved-out records. Not in 45 v1 scope; story 45-G1 is `deferred`.
3. **Migrations applied to the dev database, 2026-12-21 (closed).** `20261221120000_add_user_srs_params` (45-01) and `20261221130000_add_user_srs_fit_state` (45-05) were applied via `prisma migrate deploy`. The row-level round trip that AC3 needed is closed by story 45-G3 (test branch, 4 of 4).
4. **Real-DB rollback test: closed by story 45-G3 (2026-12-22).** `apps/backend/tests/integration/review-rating-rollback.test.ts` ran 1 of 1 on the Neon `test` branch, 0 skipped. It throws when `TEST_DATABASE_URL` is unset and skips only when the database does not answer a probe; a skip is not a pass, and none was recorded.
5. **Fitting batch: closed by story 45-G4 (2026-12-22); scheduling is ops.** `apps/backend/scripts/dev/fit-srs-params.ts` (`npm run script:fit-srs-params`) selects users at the review floor and calls `SrsFittingService.fitUserIfDue`. Observed on the test branch: `fitted 1, failed 0`, one `source = 'fitted'` row. Scheduling the production batch is an ops responsibility, not an in-process timer (decision, 2026-12-21). Ops prerequisite: run with `NODE_ENV=production` and an explicit `DATABASE_URL`.
6. **Node runtime (Node 24): closed by CI run `51105232503` (2026-12-22).** The `test` job runs Node 24 in CI; the parity gate passed there. The local shell runs Node 20.19.4, below the declared engine; local runs are not evidence for this item.
7. **Pivot-owner decision (`audio_spoken` predicate reads FSRS stability): closed (2026-12-21).** Under default parameters a first `good` or `again` on a new card schedules 0 days, and a first `easy` schedules 8 days. The pivot owner's sign-off is recorded as the acceptance in the Decisions section.
8. **Name of `get_retrievability`: closed by decision (2026-12-21).** The export is `getRetrievability`; AC1 is ticked on the renamed export.
9. **CI parity run: closed by CI runs (2026-12-22).** Gate 22 passed in the CI `test` job (`51105232503`). The browser (storybook) leg passed on a dispatched run (`51105229174`, `npm run test-storybook --workspace=@mandarin/frontend`). The browser leg is not a PR-triggered check; the dispatch is recorded here.
10. **Design-audit count drift (KF-006): closed (re-measured 2026-12-21).** KF-006 records 276 errors, 405 warnings and 681 findings; none is in a file touched by epic 45.
11. **Three type errors in `scripts/enrich`: fixed in `372e10de` (closed).**
12. **`intervalDays` semantics: decided (2026-12-21).** `intervalDays` is the FSRS scheduled days and can be 0 on a learning step; the review-item read sites handle 0 as a real value. Unit tests cover the zero case (`88f43c65`).
13. **Story 45-01 AC4 moved out to ENH-45-MIGRATE-CLEAN-DB (2026-12-23, owner decision).** `prisma migrate` on a clean database and on the existing one. The existing database leg is evidenced (dev 2026-12-21; test branch 2026-12-22, no pending migrations). The clean-database leg was not run and is moved out, not closed: the item is removed from story 45-01's acceptance criteria with the dated record in the Moved-out records section and in [docs/planning/enhancements.md](../../planning/enhancements.md). Story 45-01 is `completed`. Epic 45 closes without it because no binding AC depends on it.
14. **Story 45-05 AC1 text is stale.** The story still says "about 400 `review_rating` events". The code floor is `MIN_REVIEWS_FOR_FIT = 2000` (`apps/backend/src/modules/review/services/srs-fitting.ts:15`), recorded in story 45-G4 and in this README. The story AC text is not reworded (the binding file is not edited for it); the 2000 floor is the value the run proved.

## Design note (UI epics only)

UI: none. This epic adds an engine package, a Prisma model and backend jobs, with no user-facing surface (the binding text's `UI scope: UI: none`). The uiux-designer link is skipped because there is no component set or state list to specify. Any future learner-facing retention control is a separate epic and gets its own design note.

---

Back to the index: [Epic Plan 25-49](../../planning/epics-25-49.md)
