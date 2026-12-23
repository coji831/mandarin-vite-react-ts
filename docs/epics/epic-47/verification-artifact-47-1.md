---
purpose: "Epic 47 verification artifact (Story 47-11): the week-2 registered retention definition as implemented, the taxonomy assertion result, the empty-cohort tests, the review_rating write-path decision, and the known limitations and gate results."
status: completed
last-verified: 2026-12-22
type: implementation
---

# Epic 47 — Verification Artifact (Story 47-11)

**Scope:** committed evidence for the Epic 47 close criteria: "verification artifact with the retention
definition, the taxonomy assertion and the empty-cohort test". Measured on branch `epic-47-telemetry-kpis`
at HEAD `ffa878b9` (stories 47-1..47-10 and the backend test fixes folded into them), 2026-12-22, unless a row names
another source. This artifact does not close Epic 47; epic close is a separate phase.

Pack: [Epic 47 README](README.md). Story: [Story 47-11](story-47-11-verification-artifact.md).

## 1. Week-2 registered retention definition

Implemented in `apps/backend/src/modules/telemetry/services/week2Retention.ts` as the pure function
`computeWeek2RegisteredRetention` (no I/O, no clock). The definition, as the file's header states it:

- A registered learner is **active in week 2** when at least one `ActivityEvent` lands on **day 8 to day 14**
  after their `account_registered` event.
- A day index is the whole number of 24-hour periods elapsed since registration (floor of elapsed time
  divided by one day). Day 8 covers [8 days, 9 days); day 14 covers [14 days, 15 days).
- **Any** `ActivityEvent` type counts.
- Events at or before registration are ignored. Events of users outside the registered cohort are ignored.
  Each learner counts once.
- Guest activity is never passed in, so it is never counted.
- **Zero cohort:** `value: 0`, `insufficient: true`, `cohortSize: 0`, `activeCount: 0`.
- Otherwise `value = activeCount / cohortSize`, in [0, 1].

Constants: `MILLIS_PER_DAY`, `WEEK2_FIRST_DAY = 8`, `WEEK2_LAST_DAY = 14`.

Test file: `apps/backend/src/modules/telemetry/services/__tests__/week2Retention.test.ts` (11 tests, pinned
fixed timestamps; recorded in [Story 47-1](story-47-1-retention-metric.md) and re-run here, see section 6).

Maturity caveat (from 47-1): the function does not compare cohort age with `now`. A learner registered fewer
than 14 days ago has an unfinished week 2 and counts as inactive until it closes. Not decided in this epic
(see section 5).

## 2. Taxonomy assertion

Test: `apps/backend/src/modules/activity/__tests__/activity-taxonomy-assertion.test.ts` (Story 47-2). It is a
static test over production backend source. It asserts:

1. **Union equals the constant.** The union read from `activityEventSchema` (zod) equals
   `ACTIVITY_EVENT_TYPES` from `@mandarin/shared-types`, and the member count matches.
2. **Write-site scan.** Every `type: "<snake_case>"` literal in production source (excluding `__tests__`,
   `.test.ts`, `.spec.ts`, `.d.ts`) is a member of `ACTIVITY_EVENT_TYPES`. The test asserts the scan finds
   at least one write site, so it cannot pass vacuously.
3. **Five named members present:** `account_registered`, `review_rating`, `pinyin_reveal_logged`,
   `speaking_session_logged`, `speaking_zero_output_flagged`.
4. **Withdrawn names absent:** `track_preference_selected` and `track_switch_intent` appear in no union
   (`ACTIVITY_EVENT_TYPES`, the zod schema rejects them) and in no file under
   `apps/backend/src/modules/telemetry` (the metric queries).

**Result (run in this session):** `activity-taxonomy-assertion.test.ts` 5 of 5 passed.

Mutation check (Story 47-2): a temporary `type: "track_switch_intent"` write under
`src/modules/telemetry/` made the write-site scan and the telemetry-query scan fail, as intended; the write
was removed afterwards.

Limitation: the scan matches string literals of the form `type: "x_y"`. It does not follow a type held in a
variable or built dynamically.

## 3. Empty-cohort test (zero, not an error)

Every metric and report over an empty input returns a value of 0 with `insufficient: true` and does not throw.
Each row names the test that asserts it. All of these passed in the run in section 6.

| Metric                                                  | Test file (`apps/backend/src/modules/telemetry/services/__tests__/`) | Asserting test name(s)                                                                                                                                                                                                                                   |
| ------------------------------------------------------- | -------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Week-2 registered retention                             | `week2Retention.test.ts`                                             | "returns value 0 with insufficient true when the cohort is empty"; "returns value 0 with insufficient true for an empty cohort and no activity"                                                                                                          |
| Pivot metrics (adoption, reveal rate, churn cohort)     | `pivotMetrics.test.ts`                                               | "returns 0, not an error, when the cohort is empty"; "returns 0 with insufficient set when there are no fast_casual learners"; "returns 0 with insufficient set when there are no reviews"; "returns 0 with insufficient set for an empty activity list" |
| Switch adoption                                         | `switchAdoption.test.ts`                                             | "returns 0 with insufficient set for empty input, not an error"                                                                                                                                                                                          |
| Guardrail compliance (weekly minutes, zero-output flag) | `guardrailCompliance.test.ts`                                        | "returns 0 with insufficient true on empty input, not an error"; "returns insufficient and not flagged on empty input"                                                                                                                                   |
| Composition sanity                                      | `compositionSanity.test.ts`                                          | "returns 0 with insufficient true and no out-of-band report for no queues"; "treats queues with zero served items as insufficient, not as out of band"                                                                                                   |
| CR/PS compliance rows                                   | `crPsCompliance.test.ts`                                             | "returns every row insufficient with value 0 on empty input, without throwing"                                                                                                                                                                           |
| KPI report (aggregate of the above)                     | `kpiReport.test.ts`                                                  | "reports every empty metric as insufficient with value 0, not an error"                                                                                                                                                                                  |

The only error the CR/PS path raises is the named missing-row failure (`CrPsMissingRowError`), which is a
structural fault, not an empty input (Story 47-8).

## 4. `review_rating` write-path decision

**Decision:** the same-transaction write is authoritative. `review_rating` is written inside the review upsert
transaction, through `ActivityService.recordWithin(tx, ...)`.

- Code: `apps/backend/src/modules/review/services/ReviewService.ts:752`:
  `await this.activityService.recordWithin(tx, userId, { type: "review_rating", payload });`
- Test: `apps/backend/src/modules/review/services/__tests__/ReviewService.test.ts`, "writes review_rating
  inside the upsert transaction with its client" (line 578), and the failure case where the record throws
  (line 615).

**Decided 2026-12-22 (option A, same-transaction).** The owner delegated the conflict between Epic 32 AC1
(non-blocking) and the in-transaction write. The decision keeps the write inside the SRS transaction. AC1's
non-blocking claim now holds for every event except `review_rating`. Epic 32's scope bullet, AC1, AC4 and BR
pre-answers were corrected in the epic 32 commit, and `docs/planning/epics/epic-32.md` records the decision
in `## Decision 2026-12-22: review_rating write path`. The trade-off: a failed activity insert fails that one
review, and the same database fault would already fail the SRS upsert in that transaction.

**Still open (flagged, not edited here):** the Epic 32 close artifact (`docs/epics/epic-32/verification-artifact-32-7.md`,
section "review_rating server-time anchor") still records the post-commit placement. The ADR-06 source in the
research docs still says async-after-commit. Epic 48 (`docs/planning/epics/epic-48.md`, lines 30 and 80) says all
telemetry is non-blocking, so its release-gate check needs a `review_rating` exception.

## 5. Known limitations and open items

Each item is taken from the named story's own Status section, or from the epic's open questions.

- **PathTransitionEvent: switch metric kept fixture-only (correction at close, 2026-12-22).** The switch metric
  (47-5) stays labelled fixture-only. An earlier statement that "no committed writer" exists is withdrawn: a
  `pathTransitionEvent.create` is in code at `apps/backend/src/modules/bridge/repositories/BridgeRepository.ts:186`
  (`createTransition`, called inside the bridge confirm transaction). Epic 41 is not closed, and 47 has not
  verified production rows, so the label stays until Epic 41 closes. Owner: epic 41. Recommended one-line note for
  epic 41's dependency section ("47 reads the rows of `PathTransitionEvent` for the switch metric") awaits owner
  acknowledgement; epic 41's file was not edited.
- **`PIVOT_MASTERED_SPOKEN_MIN` value (decided, 2026-12-22).** Value `300`, kept at
  `apps/backend/src/config/gate-thresholds.ts:38`, inside the load-time band [200, 300]. 47-4 asserts the band; the
  value is recorded here as decided.
- **Zero-output emitter from the request path.** The `speaking_zero_output_flagged` event is emitted from
  `SpeakingGuardrailService.getStatus` (request path), not a cron. Epic 37 owns the emitter. 47-6 reads fixtures
  either way.
- **Guardrail target unit and floor (decided, 2026-12-22).** The target unit is hours: `weeklyStudyHours` on PhaseGate
  (Int, nullable, values 7, 5, 3, 2, no default), with a 120-minute floor. Test "treats weeklyStudyHours as hours",
  commit `9860dd05`. The earlier conflict with Epic 37 AC5 is closed for 47's reads; Epic 37's own text was not
  re-checked in this close.
- **Soft-deleted users still count as registered.** Registered-only is enforced by a `User` existence join, not a
  `deletedAt` filter (47-3). Deletion policy for these reads is not decided in epic 47.
- **KPI aggregate reads the whole log per request.** `KpiReportService` reads `ActivityEvent` and
  `PathTransitionEvent` over `[epoch, now)` on each request (47-9). The query cost is O(log volume). It must stay
  behind the admin guard (`GET /v1/admin/telemetry/kpis`) until it is measured. Any index: owner epic 32. A volume
  threshold at which a window or cache is required: owner the epic 48 release gate. Carry-forward (b).
- **Soft-deleted refresh (closed, owner decision: fail closed).** Refresh rejects every soft-deleted user, not only
  admins (commit `3aaa2d54`). `getProfileWithRole` returns `isAdmin` false for a soft-deleted profile (commit `3aaa2d54`).
  Carry-forward (o) closed by the owner's decision.
- **Behaviour changes for review.** (1) `GET /me` returns `isAdmin` (commit `d58cafcd`). (2) The `/admin/telemetry` route
  is behind an admin route guard (commit `ffa878b9`). (3) AuthContext refetches `/auth/me` after login and register; the
  login body is no longer cast to a user, and `isAdmin` is false when `/auth/me` fails (commit `ffa878b9`). (4) Refresh
  rejects every soft-deleted user, a fail-closed tightening (commit `3aaa2d54`). (5) `isAdmin` fails closed for a
  soft-deleted profile (commit `3aaa2d54`). (6) Unused `getUserById` and the activity barrel re-export are removed
  (commit `3aaa2d54` and story 47-4); no behaviour change.
- **Admin caption is a client gate.** `TelemetryReportView` renders the caption from an `isAdmin` prop, which the page
  derives from the auth user's `isAdmin` (from `GET /me`). The API `AdminGuard` enforces the data; the caption only
  hides UI and is not a server-side control.
- **Telemetry integration test passes 8 of 8 (re-run 2026-12-22; test-branch re-run in story 47-G5 is the evidence of record).** `tests/integration/telemetry-read-adapters.test.ts`
  was re-run in this session through `npx vitest --config vitest.integration.config.ts run` in `apps/backend`. The earlier
  "no disposable test database" blocker was a shell-level check (`DATABASE_URL` and `TEST_DATABASE_URL` are not visible in
  the shell); the project's test runner loads `.env.local` itself. It is not a blocker. Carry-forward (j) closed.
- **Auth parity integration test passes 17 of 17 (re-run 2026-12-22).** `tests/integration/nest/auth-parity.test.ts` was
  re-run in this session with the same command. The earlier 10 of 17 failure is resolved. Carry-forward (p) closed.
- **Bridge migration schema check PASS (2026-12-22, item H).** Read-only assertion through `npx prisma db execute` with a
  DO block: tables `PathTransitionEvent` and `BridgeQueueItem` exist with 10 and 8 columns. The block raises on purpose and
  rolls back; no writes.
- **CR-02 / CR-05 two-clause rows.** Each row with two clauses takes the lower clause ratio (47-8). CR-02 is
  the recognition-entry clause and the handwriting-subset clause. CR-05 is the character-preview clause and the
  pivot-threshold clause. This is a recorded mapping choice.
- **CR-05 "Month 4" clause not modelled.** The pivot check uses the spoken-word threshold only; the research text's
  alternative trigger (Month 4, or 200 to 300 spoken words) is not modelled (47-8).
- **CR-04 does not filter by month.** The caller supplies months 1 to 3 queues (47-8).
- **PS-06 ordering clause not checked.** PS-06 checks the example items, not the Tier 4 ordering that follows
  Tier 3 (47-8).
- **The admin flag is `isAdmin`, not the epic 48 role.** 47-9 adds `User.isAdmin` (migration
  `20261222140000_add_user_is_admin`) and the `AdminGuard`. Epic 48's Minimal RBAC names a `role` field. Epic 48
  must reconcile: derive `role` from `isAdmin`, or replace `isAdmin` with `role` in one migration that backfills
  it. Epic 48's doc is not changed here. Reconciled 2026-12-22: `User.role` lands in epic 48 with `ADMIN` mapped to `isAdmin` true (epic 48 `## Decisions`, owner acknowledgement).
- **Zero-output flag is not activity-aware.** The pure guardrail function has no activity input, so a learner away
  with past speaking history can be flagged (47-6).
- **Week-2 maturity.** Retention does not exclude learners whose week 2 has not yet closed (section 1).
- **Guardrail and composition not in `KpiReport`.** The shared report type has no field for 47-6 or 47-7 sections
  (47-9). Their inputs have no read adapter. `cleanHanziAdoption`, `pivotChurnCohort` and the CR/PS rows other than
  CR-03 are `insufficient: true` in production until a learner-state adapter ships (47-9).

## 6. Gate results

Results are copied from the story docs' verification tables or measured in this session, as the Source column says.

Correction (2026-12-22, test database): in the read-adapter integration row, the variable is `TEST_DATABASE_URL` (the Neon `test` branch, copied into `DATABASE_URL` by `tests/setup.ts`), not `DATABASE_URL`. The row's result was first recorded on the dev branch database in this session; integration runs never target the dev branch. The re-run on the Neon `test` branch (story 47-G5, 2026-12-22, 8 of 8, 0 skipped) is the evidence of record.
Nothing here is an estimate. A row reads "not run" where no run was made.

| Gate                                   | Command                                                                                                                                                 | Result                                                                                                                    | Source                                       |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------- |
| Targeted backend tests (this artifact) | `npx vitest run src/modules/activity/__tests__/activity-taxonomy-assertion.test.ts src/modules/telemetry` (in `apps/backend`)                           | 10 files, 108 tests passed                                                                                                | Measured 2026-12-22                          |
| Taxonomy assertion alone               | `npx vitest run --root apps/backend src/modules/activity/__tests__/activity-taxonomy-assertion.test.ts`                                                 | 5 of 5 passed                                                                                                             | Measured 2026-12-22                          |
| Week-2 retention unit tests            | `npx vitest run src/modules/telemetry` (47-1)                                                                                                           | 11 passed, 0 failed                                                                                                       | Story 47-1 record                            |
| Taxonomy mutation check                | temporary `track_switch_intent` write under telemetry                                                                                                   | fails 2 tests as intended; write removed                                                                                  | Story 47-2 record                            |
| Read-adapter integration test          | `npx vitest run --config vitest.integration.config.ts tests/integration/telemetry-read-adapters.test.ts` (in `apps/backend`, needs `TEST_DATABASE_URL`) | **PASS 8 of 8, 0 skipped** (Neon `test` branch, story 47-G5, 2026-12-22; the earlier dev-branch run is superseded)        | Re-run 2026-12-22. Carry-forward (j) closed  |
| Auth parity integration test           | `npx vitest run --config vitest.integration.config.ts tests/integration/nest/auth-parity.test.ts` (in `apps/backend`)                                   | **PASS 17 of 17, 0 skipped** (Neon `test` branch, story 47-G5, 2026-12-22)                                                | Re-run 2026-12-22. Carry-forward (p) closed  |
| Storybook suite                        | `npm run test-storybook --workspace=@mandarin/frontend`                                                                                                 | PASS: 64 files, 280 tests                                                                                                 | Measured at close 2026-12-22 (README gate 7) |
| CR/PS compliance                       | `npx vitest run apps/backend/src/modules/telemetry` (47-8)                                                                                              | 7 files, 89 tests pass                                                                                                    | Story 47-8 record                            |
| KPI endpoint and guard                 | `npx vitest run` (47-9)                                                                                                                                 | 16 files, 192 tests pass                                                                                                  | Story 47-9 record                            |
| Reports page                           | `npm run test:full` (47-10)                                                                                                                             | 322 + 288 + 1 files, 5562 tests pass                                                                                      | Story 47-10 record                           |
| Design foundation audit                | `npm run design-audit:foundation` (47-10)                                                                                                               | pass, no page-anatomy findings                                                                                            | Story 47-10 record                           |
| Page inventory                         | `npm run check:page-inventory` (47-10)                                                                                                                  | pass, 32 entries                                                                                                          | Story 47-10 record                           |
| Full suite after story 47-9            | `npm run test:full` (47-9)                                                                                                                              | 5 backend failures, all in 47-1..47-8 code; fixed in the 47-3 to 47-9 story commits                                       | Story 47-9 record and fix commit             |
| Tier 2 at epic close (gates 6-20)      | `quality-gates`                                                                                                                                         | Run at close, recorded in the Epic 47 README verification table; gates 7, 11, 12 PASS; integration rows PASS (2026-12-22) | Epic 47 README                               |
| Backend audit                          | `backend-audit` skill                                                                                                                                   | **Not run** in this story                                                                                                 | This story                                   |
| Full backend test changed scope        | `npm run test:changed:backend`                                                                                                                          | Not run as a script; targeted vitest run above used instead                                                               | This session                                 |
| Commit message check                   | `npm run check:commit-message` (gate 21)                                                                                                                | Run after the commit, outside this artifact                                                                               | Story 47-11                                  |
| Format check                           | `npm run format:check` on this file                                                                                                                     | Recorded in the story 47-11 Verification table                                                                            | Story 47-11                                  |

Known pre-existing red, not from this epic: `npm run design-audit` reports 277 errors in 686 findings, none in the
telemetry or admin files (Story 47-10 record).
