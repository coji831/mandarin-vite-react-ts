---
purpose: "Epic 47 pack: Telemetry & KPIs — week-2 registered retention, pivot churn, switch adoption, speaking-guardrail and CR/PS compliance, computed from the activity log on fixtures; closed completed on 2026-12-22 with the switch real-row check and the repo-wide states[] gap moved out."
status: completed
last-verified: 2026-12-23
type: planning
---

# Epic 47: Telemetry & KPIs

**Status:** completed (closed 2026-12-22; all five binding ACs met; moved-out items recorded below)

Binding text: [`docs/planning/epics/epic-47.md`](../../planning/epics/epic-47.md) (wins on conflict; its `epic-status` is flipped to `completed` at this close, the only edit made to it). Roadmap: [Epic Plan 25-49](../../planning/epics-25-49.md).

## Goal

Make the product's own claims measurable: the north star (registered retention), the pivot's churn effect, whether learners switch paths, and whether the speaking guardrail is obeyed. Everything is read from the append-only activity log (Epic 32), so there is one write path and one retention rule. 47 adds no write path.

## Scope

**In:**

- North star: week-2 registered retention (days 8 to 14 after `account_registered`), with no guest telemetry. Stories 47-1 and 47-3.
- Pivot instrument: clean-hanzi adoption around `PIVOT_MASTERED_SPOKEN_MIN`, the reveal-tap rate (`pinyin_reveal_logged`) and the month 3-4 churn cohort keyed on pivot state. Story 47-4. The learner-state read that feeds the two pivot tiles is story 47-12.
- Switch instrument: completed switches counted from `PathTransitionEvent` rows, written by the Epic 41 bridge confirm. Story 47-5.
- Guardrail compliance: weekly speaking minutes against the per-learner target, and the two-consecutive-zero-output-week flag. Story 47-6.
- Composition sanity: served mix against intended bands over fixture composed queues. Story 47-7.
- CR-01 to CR-06 and PS-01 to PS-06 compliance rows from fixture events and state; a missing row fails the export. Story 47-8.
- The KPI endpoint, the `KpiReport` type, and the internal reports page. Stories 47-9 and 47-10.
- The verification artifact with the retention definition, the taxonomy assertion and the empty-cohort test. Story 47-11.
- Gap closure (2026-12-22): the pivot learner-state read adapter (47-12), the whole-log read volume gate (47-G2), the telemetry integration run on the disposable database (47-G5), the final-review fixes (47-G4) and the telemetry design doc with the backend module count (47-G6).

**Out:**

- CSAT and NPS surveys: not v1.
- An admin analytics console beyond the single reports surface: not v1 (C9, the S-12B admin console).
- Funnel capture for guests: not v1 (O3). Guest rows are written only with consent (T12), and 47 reads none.
- A third-party analytics vendor: not v1.
- A chart primitive on the reports page: not v1. Spine has no chart primitive; a chart is a spine change (see the Design note).
- Any new event type or any change to the write path: not v1 (clause 7). 47 reads 32's union only.
- The switch real-row check (bridge confirm writes a `PathTransitionEvent` that the switch metric reads back): moved out to ENH-47-SWITCH on 2026-12-22, done 2026-12-25 (story 47-G3).

**Edge cases (named for the stories that own them):**

- Guest: guest activity is never counted; the caption "Registered learners only; guest activity is not counted" is shown only to signed-in admins (47-9, 47-10).
- Empty: a zero denominator returns value 0 with `insufficient: true` (47-1); an empty pivot cohort returns 0, not an error (47-4).
- Error: the KPI endpoint failure returns `LOAD_ERROR` with the message "Failed to load telemetry KPIs" (47-9); the page shows the error state (47-10).
- Loading: the table shows `DataTable`'s own spinner; KPI tiles show `Skeleton` (47-10).
- Offline: not applicable to the read path beyond the error state; the reports page is an admin read, not a learner write.

## Seam contracts

- `KpiReport` type in `packages/shared-types` (`packages/shared-types/src/telemetry-kpi.ts`) — the report shape: five headline metrics and the twelve compliance rows, each metric with a value and an `insufficient` flag where the denominator can be zero. Owner: 47-9. Consumer: 47-10.
- `GET /v1/admin/telemetry/kpis` — admin-guarded (`AuthGuard` then `AdminGuard`), `{success, data}` envelope, error code `LOAD_ERROR`, message "Failed to load telemetry KPIs". It matches `ROUTE_PATTERNS.adminTelemetryKpis` (`packages/shared-constants/src/index.js`). Owner: 47-9. Consumer: 47-10. 48 owns the `/v1/admin/*` guard matrix over it.
- Read-only repository methods over `ActivityEvent` and `PathTransitionEvent` (Prisma `$queryRaw` in `apps/backend/src/modules/telemetry/repositories/TelemetryReadRepository.ts`; no writes). Owner: 47-3. Consumers: 47-1, 47-4, 47-5, 47-6, 47-8.
- Pivot learner-state source: `PivotLearnerStateReader` (pivot module, through its barrel) reads `PivotRepository` read-only; `KpiReportService` takes it through the structural `PivotLearnerSource` port. Owner: 47-12.
- Frontend route `/admin/telemetry`, constant `admin_telemetry_kpis` in `apps/frontend/src/shared/constants/paths.ts`. Owner: 47-10.
- No new event and no new write route. Event names are members of `ACTIVITY_EVENT_TYPES` (`packages/shared-types/src/index.ts`, schema at `apps/backend/src/modules/activity/schemas/activity-event.schema.ts`): `account_registered`, `speaking_session_logged`, `speaking_zero_output_flagged`, `review_rating`, `pinyin_reveal_logged`.

## Stories

| #     | Story                                                            | Status    | Commit                      |
| ----- | ---------------------------------------------------------------- | --------- | --------------------------- |
| 47-1  | Metric definitions and pure functions (week-2 retention)         | completed | aae80c6f                    |
| 47-2  | Taxonomy assertion and withdrawn-name absence                    | completed | 8eadc9ae                    |
| 47-3  | Read adapters over ActivityEvent and PathTransitionEvent         | completed | e583b24e                    |
| 47-4  | Pivot metrics: adoption, reveal-tap rate, churn cohort           | completed | a2af1f35                    |
| 47-5  | Switch adoption from PathTransitionEvent                         | completed | 35cac64b                    |
| 47-6  | Guardrail compliance: weekly minutes and zero-output flag        | completed | 9860dd05                    |
| 47-7  | Composition sanity over fixture composed queues                  | completed | d9f84aa2                    |
| 47-8  | CR-01..06 and PS-01..06 compliance rows                          | completed | 7ab74257                    |
| 47-9  | KPI endpoint and KpiReport type (admin-guarded)                  | completed | d58cafcd                    |
| 47-10 | Reports page at /admin/telemetry (archetype reports)             | completed | ffa878b9                    |
| 47-11 | Verification artifact (retention, taxonomy, empty cohort)        | completed | 69bad34a                    |
| 47-12 | Pivot learner-state read adapter (carry-forward a)               | completed | ebdd835e                    |
| 47-G2 | KPI read volume harness (10^6 rows, p95 at or under 40 s)        | completed | 0c879883, 2ecebd37          |
| 47-G3 | Switch metric on real rows; 41 AC9 and AC10 re-run               | deferred  | 21078447 (step 1 only)      |
| 47-G4 | Final-review fixes (HIGH, MEDIUM, LOW)                           | completed | f4640564                    |
| 47-G5 | Telemetry integration test observed run (disposable test branch) | completed | b38fb207                    |
| 47-G6 | Telemetry design doc and backend module count                    | completed | the 2026-12-22 close commit |

The fixes that cleared red backend tests (47-1 to 47-9) and the 47-10 reports page review fixes are folded into those story commits. SHAs in this file cite the rebuilt branch history; gate runs predate the rebuild.

Story docs: `story-47-N-<short>.md` beside this README. Gap stories: [47-12](story-47-12-pivot-learner-state-adapter.md), [47-G2](story-47-g2-kpi-volume-harness.md), [47-G3](story-47-g3-switch-metric-evidence.md) (deferred), [47-G4](story-47-g4-final-review-fixes.md), [47-G5](story-47-g5-telemetry-integration-run.md), [47-G6](story-47-g6-telemetry-design-doc.md). Their ids carry a letter, so the numeric story-name pattern in `scripts/epic-close.mjs` (`story-(\d+)-(\d+)`) does not read them; the epic close checks them by hand here.

## Acceptance criteria

These are the binding AC from `docs/planning/epics/epic-47.md`, restated. Clause-7 corrections are recorded there.

- [x] **AC1.** Week-1 registered retention is computable from committed events alone: `account_registered` (Epic 32's taxonomy) plus the existing activity events. The definition is in the verification artifact, not only in code. Verified by 47-1 and 47-11. **Wording note:** the binding AC says "week-1"; the metric the owner recorded and the code computes is week-2 (days 8 to 14 after `account_registered`, see Owner decisions). The close ticks AC1 on the owner-recorded definition. Amended 2026-12-23 (see `## Owner decisions (recorded)`): the owner's approval aligns AC1 to week-2; the owner acknowledgement line is OPERATING.
- [x] **AC2.** Every event this epic names is emitted from Epic 32's single write path as a member of the `ActivityEvent` union (the guardrail events are emitted by Epic 37). A test asserts no feature writes its own event type outside the taxonomy, and the metric queries run on fixture events. Verified by 47-2 and 47-3. `track_preference_selected` and `track_switch_intent` are withdrawn and absent from all queries.
- [x] **AC3.** Guest activity leaves no server-side event rows without consent (T12 holds). Verified by 47-3 (guest rows excluded from every read).
- [x] **AC4.** The cohort query for pivot churn returns a number on seeded fixtures, and returns zero rather than an error when the cohort is empty. Verified by 47-4 and 47-11. The production pivot tiles read real learner state through 47-12 (integration: `insufficient: false` on seeded fixtures, 2 of 2 tests on the Neon test branch).
- [x] **AC5.** The six CR and six PS compliance rows are computed from fixture events and state and reported; a missing row fails the report export. Verified by 47-8 (explicit test).

## Deferrals

- CSAT and NPS surveys -> not v1 (out of the epic's Boundary NON-GOALS; research MVP-16 lists them, deliberately deferred).
- Admin analytics console (S-12B) -> not v1 (C9). The single reports surface in 47-10 is the v1 scope.
- Guest funnel capture -> not v1 (O3). Guest rows only with consent (T12).
- Third-party analytics vendor -> not v1.
- Chart on the reports page -> not v1 (spine has no chart primitive; a chart is a spine change). v1 is tables and tiles.
- Switch real-row check (bridge confirm writes a `PathTransitionEvent`, read back by the switch metric) -> ENH-47-SWITCH (moved out 2026-12-22; see Moved-out records; done 2026-12-25, story 47-G3).
- Zero-output flag emitter (cron or request path) -> epic 37 owns the emission; 47-6 reads fixtures.
- Fast Casual composer owner: epic 35 (weighted composition, 80/20/0 bands, LoopPreview). Epic 38 owns the fast_casual adapter only. Source: docs/planning/epics-25-49.md rows 35 and 38. CLOSED (2026-12-22).

## Carry-forwards at close (status as of 2026-12-22; owners named)

- (a) **closed by story 47-12 (2026-12-22).** Pivot KPIs `cleanHanziAdoption` and `pivotChurnCohort` read real learner state through `PivotLearnerStateReader`. Integration on the Neon test branch: `pivot-learner-state.test.ts` 2 of 2, 0 skipped. Epic 40 is not reopened.
- (b) **closed (2026-12-22, owner threshold, measured).** The KPI aggregate reads the whole activity log per request. Owner decision 2: gate p95 at or under 40 s at 10^6 rows. Measured by 47-G2: p95 29958 ms, max 31896 ms over 30 runs on 1,002,595 rows, PASS. The index is not added in 47: it stays with epic 32, and an index request to epic 32 is the follow-up if the threshold is tightened. The admin guard stays on the endpoint.
- (c) **moved out: ENH-47-SWITCH (2026-12-22).** The switch metric is fixture-only in 47. A `PathTransitionEvent` insert exists in code at `apps/backend/src/modules/bridge/repositories/BridgeRepository.ts:186` (`createTransition`, inside the bridge confirm transaction), and epic 41 is `completed` (2026-12-20). The real-row check is not done (story 47-G3, deferred); the label stayed until ENH-47-SWITCH landed (2026-12-25, `tests/integration/bridge-switch-metric.test.ts`).
- (d) **decided.** Guardrail target: unit is hours (`weeklyStudyHours` on PhaseGate, Int nullable, values 7/5/3/2, no default); floor 120 minutes; test "treats weeklyStudyHours as hours" (commit `9860dd05`).
- (e) **CLOSED (decided 2026-12-22, same-transaction).** `review_rating` is written inside the SRS write transaction at `apps/backend/src/modules/review/services/ReviewService.ts:752` through `recordWithin(tx)`. Epic 32 was updated to match in the epic 32 commit (scope bullet, AC1, AC4, BR pre-answers, and `## Decision 2026-12-22: review_rating write path`). Epic 48's release-gate exception is closed: the telemetry flags bullet (line 35) and AC9 (line 87) of `epic-48.md` carry the `review_rating` exception (owner acknowledgement in epic 48 `## Decisions`, 2026-12-22).
- (f) **closed (2026-12-22).** Epic 48 reconciles `User.isAdmin` (added in 47-9) with the Minimal RBAC `User.role`: `Role model (reconciled 2026-12-22)` in epic 48's RBAC section, with owner acknowledgement in epic 48 `## Decisions`.
- (g) **closed.** Telemetry no longer imports the activity barrel for `TAXONOMY_ONLY_EVENT_NAME`; the constant moved to shared-types (commit `a2af1f35`).
- (h) **closed.** `isAdmin` is on `GET /me` (commit `d58cafcd`) and the frontend route `/admin/telemetry` is behind an admin route guard (commit `ffa878b9`). The API admin guard stays the enforcement point.
- (i) **closed as recorded.** CR-02, CR-03, CR-04, CR-05 and PS-06 are recorded in story 47-8 as named limitations, where the implementation differs from the research clause. The research pack is not in this repository, so the definition text was not re-read in this run (see story 47-8).
- (j) **closed (2026-12-22, test branch).** The telemetry read-adapter integration test passes 8 of 8 on the Neon `test` branch (story 47-G5, 0 skipped). The 8 of 8 figure first recorded at the 47 close came from a dev-branch run; that run is superseded by the test-branch run, which is the evidence of record. Migrations `20261222120000`, `20261222130000` and `20261222140000` are in the dev database; item H (bridge check) is closed.
- (k) **closed (2026-12-22).** `PIVOT_MASTERED_SPOKEN_MIN` value is decided: `300` in `apps/backend/src/config/gate-thresholds.ts`, inside the band [200, 300]. Fast Casual composer owner: epic 35 (closed; see Deferrals).
- (l) **closed.** The admin caption is a client gate, not a server gate: `TelemetryReportView` renders it from an `isAdmin` prop, which the page derives from the auth user's `isAdmin` (received from `GET /me`, commit `d58cafcd`). The API `AdminGuard` enforces the data; the caption only hides UI.
- (m) **moved out: ENH-REPO-STATES-401 (2026-12-22).** `states[]` is absent from every `.github/page-inventory.json` entry. Epic 47's own entry needs no `states[]`, because the schema has no `states` field (verified). The repo-wide gap is not an epic 47 AC.
- (n) **moved out: ENH-REPO-STATES-401 (2026-12-22).** The shared auth-guard 401 message wording is a shared convention and was not changed in 47. Not an epic 47 AC.
- (o) **closed (owner decision: fail closed).** Refresh rejects every soft-deleted user, not only admins (commit `3aaa2d54`). `getProfileWithRole` returns `isAdmin` false for a soft-deleted profile (commit `3aaa2d54`). The decision is recorded in Owner decisions below and in the verification artifact.
- (p) **closed (2026-12-22, test branch).** `apps/backend/tests/integration/nest/auth-parity.test.ts` passed 17 of 17 on the Neon `test` branch (story 47-G5, 0 skipped) after migration `20261222140000_add_user_is_admin` was applied. Before that, 10 of 17 failed because the migration was not applied to the test database.
- (q) **CLOSED by owner answer 4A (2026-12-22).** The ADR-06 clause text is recorded in epic 48 `## Decisions` ("ADR-06 clause, recorded in repo"). The 2026-12-22 search record is kept for history: `Grep` for `ADR[ -_]?0?6\b|ADR06` across the repo returned five files, and no standalone ADR-06 text exists in the repo. The research pack is not in this repository. The operative reference is epic 32's `## Decision 2026-12-22: review_rating write path`.
- (r) **named limitation (47-12, not an AC).** `PhaseGate` has no foreign key to `User`, so the registered-only guard is not applied on the pivot read path. Guests have no PhaseGate row; an orphan PhaseGate row from a hard-deleted user would count. The whole pivot cohort is read on every KPI request; its cost is the volume figure in carry-forward (b).

## Owner decisions (recorded)

The owner delegated these items; the recommendation below was taken and is recorded here.

- **47 AC1 amended, 2026-12-23 (owner final approval, epic 48 close).** Amended 2026-12-23: week-1 changed to week-2 to match the owner-recorded metric and `week2Retention.ts`. D5 superseded for AC1 only. AC1 now reads week-2 registered retention (days 8 to 14 after `account_registered`), as the code computes it. The binding text in `docs/planning/epics/epic-47.md` is not edited (the owner's approval is recorded here, and the binding wording is left as written, per the epic close rules). Owner acknowledgement line (OPERATING, the owner executes outside the epic): "Owner acknowledgement, 2026-12-23: 47 AC1 reads week-2 registered retention as recorded in the 47 README."
- **Epic 45 and 47 closure is part of epic 48, 2026-12-23.** Owner direction: from this point the 45 and 47 closures are scope of epic 48 and ride in the epic 48 PR. Final approval by the owner. Limitations are narrowed on record, never by weakening an assertion.

- **Epic 47 reopened, 2026-12-22 (gap-closure plan).** Owner direction, relayed to the planning run on 2026-12-22, reopened epic 47 with story 47-12 for the pivot learner-state read adapter (item A). Gap stories 47-G2 to 47-G6 were added. Story 47-G1 has no assignment in the owner direction and is not created. Epic 41 is `completed`: its AC9 and AC10 evidence is in `apps/backend/src/modules/bridge/services/__tests__/verification-41-9.test.ts`.
- **Owner answers, 2026-12-22 (1A to 7A).** Recorded here as the owner acknowledgement, then applied to epic 48 `## Decisions`: 1A item G closed (roadmap row 40 set to completed to match its file; pivot adapter stays with 47 per the reopen); 2A the 12 named gaps of epic 45 are taken over by 48; 3A completed-with-gaps counts as complete for the "31-47 complete" rule, and the gaps of 45 and 47 move into 48; 4A ADR-06 clause recorded in 48 (carry-forward (q) closed); 5A item H stays open as an owner action, closed by the read-only bridge check PASS; 6A epic 41 closes before 48 starts (item C); 7A the pivot adapter story is planned in 48 (superseded by the reopen: 47-12 is in 47).
- **Close-all proposal, approved 2026-12-22 (this close).** The owner approved the close-all proposal with the adjustment that both closes (epic 45 and epic 47) ride in the epic 48 pack's PR (#98). The owner's decisions in that approval, as applied here:
  1. Linux binding load moved out of epic 45 to ENH-45-LINUX (see epic 45 README, Moved-out records). The check script is kept.
  2. Volume gate (item B, carry-forward (b)) raised to p95 at or under 40 s at 10^6 rows, because the metric does not matter yet. Measured p95 29958 ms (30 runs, 1,002,595 rows, PASS). Recorded with the original 1 s threshold and its 29829 ms run kept as history (story 47-G2). The index is epic 32's and is not changed.
  3. Switch real-row check (story 47-G3) moved out to ENH-47-SWITCH, the approved fallback. Story 47-G3 is `deferred`. The seeded-row read in `telemetry-read-adapters.test.ts` (8 of 8 on the test branch) is evidence of the read, not of the bridge write.
  4. Storybook browser leg and Node 24 CI (epic 45 gap 6 and 9) ticked on observed green runs (story 45-G2).
  5. Item E (repo-wide `states[]` and the 401 wording) moved out to ENH-REPO-STATES-401; no epic AC.
  6. Item I (telemetry feature design doc) and item F (backend design doc module count, 29) written and corrected under story 47-G6; `generate:system-map` and `check:system-map` run after the edit.
  7. Status: epic 47 `completed`, with all five binding ACs ticked and the moved-out items recorded above (AC1 wording note in the AC section).
- **Review_rating write path, owner acknowledgement (2026-12-22).** The owner delegated the AC1 / AC4 / ADR-06 conflict and chose option A: the write stays inside the SRS transaction (`ActivityService.recordWithin(tx)`, `ReviewService.ts:752`). Epic 32's scope bullet, AC1, AC4 and BR pre-answers were corrected to match in the epic 32 commit, and a `## Decision 2026-12-22: review_rating write path` section records the reason and trade-off. Epic 48's release-gate exception was recorded 2026-12-22 (epic 48 lines 35 and 87, `## Decisions`).
- **Epic 48 telemetry gate.** `docs/planning/epics/epic-48.md` flags and AC9 now carry the `review_rating` exception, per epic 32's `## Decision 2026-12-22: review_rating write path`: telemetry is non-blocking (async, never fails or slows a request), except `review_rating`, which is written inside the SRS transaction. The change to the epic 48 binding text was applied under the owner's close-all approval (see the Close-all proposal item above and epic 48 `## Decisions`).
- **Verification artifact location.** `docs/epics/epic-47/verification-artifact-47-1.md`, committed. The repo-root `verification-artifacts/` directory is gitignored, so it is rejected: an artifact that the repo does not track would not survive as a record.
- **Metric name.** "week-2 registered retention" (days 8 to 14 after `account_registered`). D5 is cited only as the decision id.
- **Active in week 2.** Any `ActivityEvent` on days 8 to 14 after `account_registered`. No launch gate. The 10% cohort's week-1 retention is recorded as the baseline.
- **KPI endpoint guard.** Admin-guarded at `GET /v1/admin/telemetry/kpis`.
- **UI scope.** v1 is tables and tiles only, no chart. The guest caption "Registered learners only; guest activity is not counted" is shown only to signed-in admins. Table loading uses `DataTable`'s own spinner; `Skeleton` is used for KPI tiles.

### Gap decisions recorded at close (2026-12-22)

Each item cites the commit that carries it. Items marked "behaviour change" need a reviewer's sign-off.

- **Guardrail target unit and floor (decided).** Unit is hours: `weeklyStudyHours` on PhaseGate (Int, nullable, values 7/5/3/2, no default). Floor 120 minutes. Test "treats weeklyStudyHours as hours", commit `9860dd05`. Carry-forward (d).
- **PIVOT_MASTERED_SPOKEN_MIN (decided).** Value `300`, kept in `apps/backend/src/config/gate-thresholds.ts`, inside the load-time band [200, 300]. Carry-forward (k).
- **Volume gate threshold (owner decision, measured).** p95 at or under 40 s at 10^6 rows (`P95_THRESHOLD_MS = 40_000` in the harness). The 1 s threshold of the first run is history. Carry-forward (b).
- **Fast Casual composer owner (closed 2026-12-22, owner epic 35).** `docs/planning/epics-25-49.md` names epic 35 for weighted composition and the 80/20 split (its `LoopPreview` contract), and epic 38 for the `fast_casual` adapter.
- **Shared types constant (closed).** `TAXONOMY_ONLY_EVENT_NAME` moved to shared-types, commit `a2af1f35`. Carry-forward (g).
- **isAdmin on /me and the admin route guard (closed).** Commits `d58cafcd` and `ffa878b9`. Carry-forwards (h) and (l). Behaviour change for review: the admin route guard on `/admin/telemetry`, and the AuthContext refetch of `/auth/me` after login and register.
- **Refresh rejects soft-deleted users (closed, owner decision: fail closed; behaviour change for review).** Commit `3aaa2d54`: `AuthService.refresh` rejects a refresh for every soft-deleted user, not only admins. Carry-forward (o) closed.
- **isAdmin fails closed for soft-deleted profiles (closed).** Commit `3aaa2d54`: `getProfileWithRole` returns `isAdmin` false when the profile is soft-deleted.
- **AuthContext login and register (closed).** Commit `ffa878b9`: the login body is no longer cast to a user; `isAdmin` is false when `/auth/me` fails after login. The refetch of `/auth/me` after login is recorded as a behaviour change for review.
- **Dead code removed (closed).** Commit `3aaa2d54` removes the unused `getUserById` from the auth service; story 47-4 leaves no activity barrel re-export of `TAXONOMY_ONLY_EVENT_NAME`.
- **CR/PS rows (recorded).** CR-02, CR-04, CR-05 and PS-06: named limitation, implementation differs (see story 47-8). CR-03 "next tier unlocks": named limitation, not implemented; the nudge never locks a tier. Carry-forward (i) closed as recorded.
- **WordPopover race (fixed).** Fixed with an awaited `waitFor` in the test, commit `2d41559e`. Not added to `known-failures`.
- **Storybook gate (PASS).** `npm run test-storybook --workspace=@mandarin/frontend`: 64 files, 280 tests (the 2026-12-22 close record).
- **Switch metric (correction).** The earlier "no committed writer" statement is withdrawn. A `PathTransitionEvent` insert exists at `apps/backend/src/modules/bridge/repositories/BridgeRepository.ts:186`, inside the bridge confirm transaction. The switch metric was labelled fixture-only until ENH-47-SWITCH landed (2026-12-25).

### Cross-epic recommendations (not applied: owner acknowledgement required)

The binding epic files (`docs/planning/epics/epic-NN.md`) change only to flip `epic-status`, except where the owner's close-all approval names a change (epic 48 `## Decisions`, applied at this close). The recommendations below are recorded for the owners of the other epics.

- **Epic 32, AC4 and ADR-06 (carry-forward (e)).** Applied under the owner acknowledgement recorded above (option A, same-transaction); `epic-32.md` corrected in the epic 32 commit. Epic 48's release-gate exception was applied 2026-12-22.
- **Epic 41, dependency note (carry-forward (c)).** Recommendation: add the line "47 reads the rows of `PathTransitionEvent` for the switch metric". Also record that the writer exists at `BridgeRepository.ts:186`. Not applied to `epic-41.md` in this close.
- **Epic 48, RBAC section (carry-forward (f)).** Applied in epic 48 `## Decisions` (role model acknowledgement, 2026-12-22).
- **Auth refresh (carry-forward (o), closed).** No planning epic file owns the auth refresh path, so there is no file to change.
- **Epic 40, pivot adapter (carry-forward (a)).** Closed by story 47-12 in epic 47; epic 40 is not reopened and its file is not edited.

### Open questions (not blocking)

- AC1 "week-1" versus the week-2 metric: the owner must confirm the week-2 reading before ship (see the AC1 wording note).
- Branch history: about 55 commits on the epic 47 branch are not cleaned up. Decision pending from the owner (option B rewrite, force-push), listed as an open item below.
- Zero-output flag emitted from a cron or the request path: owned by Epic 37. 47-6 reads fixtures either way.
- `StudyQueueComposer` owner and the Fast Casual composer: the class is at `apps/backend/src/modules/study/services/StudyQueueComposer.ts:234`; the Fast Casual composer owner is epic 35 (closed 2026-12-22); epic 38 owns the fast_casual adapter only.

## Verification (at close)

Epic 48 close re-run, 2026-12-23, HEAD `fdb51e48`: the Tier 2 gate table, the four database-write suites and the audit records are in [`docs/epics/epic-48/evidence/tier2-run.md`](../epic-48/evidence/tier2-run.md) and the epic 48 README `## Verification (at close)`. The 47 tables below are the 2026-12-22 close record and are kept as written.

Close run on branch `epic-48-release-readiness` (HEAD `21078447` before the close commit; the epic 47 branch history was carried into it). Gates 1 to 22 were measured at the 47-10 review-fix state; gates 11 and 12 were run at the first close-record state, with their fixes now in `d58cafcd` and `ffa878b9` (both states predate the history rebuild). The 2026-12-22 rows below are the close-time evidence for the gap stories.

| #   | Gate / evidence                    | Command                                                                                                                                                          | Result                                                                                                                                                                                                                                                                                                                                 |
| --- | ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Format                             | `npm run format:check`                                                                                                                                           | PASS at the close commit (the one pre-existing style warning in `story-47-g4-final-review-fixes.md` is fixed in the close commit)                                                                                                                                                                                                      |
| 4   | Type-check + build                 | `npm run build`                                                                                                                                                  | PASS (exit 0) at the 47-10 review-fix state                                                                                                                                                                                                                                                                                            |
| 6   | Full tests                         | `npm run test:full`                                                                                                                                              | PASS: 288 files / 2235 tests (frontend and backend) and 1 file / 16 tests (srs-core), measured at the 47-10 review-fix state. Backend 47-12 run: 326 files / 3333 tests PASS (story 47-12 record)                                                                                                                                      |
| 7   | Story tests + ledgers              | `npm run check:registry-stories`, `check:module-boundaries`, `check:page-inventory`; `npm run test-storybook --workspace=@mandarin/frontend`                     | PASS (page-inventory: 32 entries, 30 conform, 2 diverge). `test-storybook` PASS: 64 files / 280 tests (recorded 2026-12-22)                                                                                                                                                                                                            |
| -   | Telemetry read-adapter integration | `npx vitest run --config vitest.integration.config.ts tests/integration/telemetry-read-adapters.test.ts` (apps/backend, `TEST_DATABASE_URL`, Neon `test` branch) | **PASS 8 of 8, 0 skipped** (story 47-G5, 2026-12-22)                                                                                                                                                                                                                                                                                   |
| -   | Auth parity integration            | `npx vitest run --config vitest.integration.config.ts tests/integration/nest/auth-parity.test.ts` (apps/backend, `TEST_DATABASE_URL`, Neon `test` branch)        | **PASS 17 of 17, 0 skipped** (story 47-G5, 2026-12-22)                                                                                                                                                                                                                                                                                 |
| -   | Pivot learner-state integration    | `npx vitest run --config vitest.integration.config.ts tests/integration/pivot-learner-state.test.ts` (apps/backend, `TEST_DATABASE_URL`)                         | PASS 2 of 2, 0 skipped (story 47-12, 2026-12-22)                                                                                                                                                                                                                                                                                       |
| -   | KPI volume gate                    | `npm run db:test:run -- scripts/verify/kpi-volume-harness.ts` (Neon test branch)                                                                                 | 1,000,000 seeded rows; whole log 1002595 rows; 30 runs; p95 29958 ms; `threshold p95 <= 40000 ms: PASS` (story 47-G2)                                                                                                                                                                                                                  |
| 8   | Design lint                        | `npm run design:lint`                                                                                                                                            | PASS (at the 47-10 review-fix state)                                                                                                                                                                                                                                                                                                   |
| 10  | Backend type-check                 | `npm run typecheck --workspace=@mandarin/backend`                                                                                                                | PASS (exit 0)                                                                                                                                                                                                                                                                                                                          |
| 11  | Frontend audit skill               | `.claude/skills/frontend-audit/SKILL.md`                                                                                                                         | PASS at the first close-record state; fixes in `ffa878b9`. 5 findings: 4 fixed, 1 accepted (cross-feature hook import, an existing repo pattern). Carry-forward (m) is moved out to ENH-REPO-STATES-401                                                                                                                                |
| 12  | Backend audit skill                | `.claude/skills/backend-audit/SKILL.md`                                                                                                                          | PASS at the first close-record state; fixes in `d58cafcd`. 5 findings: 1 verified not a defect, 2 fixed, 2 carried forward (carry-forward (n), moved out to ENH-REPO-STATES-401; carry-forward (b), closed by the owner threshold). Behaviour change in `d58cafcd`: refresh ignores soft-deleted admins, a fail-closed auth tightening |
| 13  | Docs + AC + truth-check            | `npm run check:system-map`, `npm run check:doc-links`                                                                                                            | PASS at the close commit (map regenerated; 127 pinned doc links, 0 new, 0 stale). Spine canary count 170 corrected to 172 in `docs/guides/design/spine-usage.md` at the first close                                                                                                                                                    |
| 14  | Design parity                      | `npm run check:design-parity`                                                                                                                                    | PASS                                                                                                                                                                                                                                                                                                                                   |
| 15  | Name discipline                    | `npm run check:spine-parity`                                                                                                                                     | PASS                                                                                                                                                                                                                                                                                                                                   |
| 16  | Class catalog                      | `npm run check:class-catalog`                                                                                                                                    | PASS                                                                                                                                                                                                                                                                                                                                   |
| 17  | Rule surface budget                | `npm run check:load`                                                                                                                                             | PASS                                                                                                                                                                                                                                                                                                                                   |
| 18  | Solar parity                       | `npm run check:solar-parity`                                                                                                                                     | PASS                                                                                                                                                                                                                                                                                                                                   |
| 19  | Content seed validation            | `validate:radical-content`, `validate:grammar-content`, `validate:chengyu-content`                                                                               | PASS (all three)                                                                                                                                                                                                                                                                                                                       |
| 20  | Custom-property closure            | `npm run check:closure`                                                                                                                                          | PASS                                                                                                                                                                                                                                                                                                                                   |
| 21  | Commit message                     | `npm run check:commit-message`                                                                                                                                   | PASS at the first close (15 checked, 0 findings, 1 warning); re-run over the epic 47 close range after the close commit                                                                                                                                                                                                                |
| 22  | Parity                             | `npm run test:parity`                                                                                                                                            | PASS (16 tests)                                                                                                                                                                                                                                                                                                                        |
| 9   | Design audit (parked)              | `npm run design-audit:foundation`                                                                                                                                | PASS as the foundation subset (0 page-anatomy findings of 686). Gate 9 is parked (2026-12-13); recorded for reference only                                                                                                                                                                                                             |
| -   | Epic close check                   | `npm run epic:close`                                                                                                                                             | Run at the close commit; see the close report. The earlier `node scripts/epic-close.mjs --check --epic 47` passed with 0 findings                                                                                                                                                                                                      |

**Correction (2026-12-22, test database).** The 8 of 8 and 17 of 17 integration results first recorded at the 47 close came from a dev-branch database. Integration runs never target the dev branch. They are re-recorded on the Neon `test` branch by story 47-G5 with the same counts. The environment variable for integration runs is `TEST_DATABASE_URL` (copied into `DATABASE_URL` by `tests/setup.ts`); the earlier `DATABASE_URL` wording in gate rows is superseded.

**Open Tier 2 rows:** none. Gates 7, 11 and 12 are PASS at their recorded states. Epic 47 is `completed`: all five binding ACs are ticked, and the items listed under Moved-out records are moved out with a dated record, not open gaps.

### Tier 2 run, 2026-12-23

Evidence recorded from the close run of 2026-12-23 on branch `epic-48-release-readiness` (HEAD `b8285a8a` before the close commit). The counts and results are as reported by that run; the docs run recorded them and did not re-execute the Tier 2 suite. Gate 9 is parked (2026-12-13) and was not run.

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
| Gate 12, backend audit   | `.claude/skills/backend-audit/SKILL.md`                                                                     | PASS: 0 blocking; see Backend audit (2026-12-23)                                                                                                    |

### Backend audit, 2026-12-23

Skill `.claude/skills/backend-audit/SKILL.md` (gate 12). Result: 0 blocking. Areas 1 to 9 PASS: error format, architecture boundaries, input validation, DI, Prisma safety, test coverage, API contract, security, and doc truth.

- **M1 (medium), named gap, moved out.** `apps/backend/src/modules/telemetry/services/KpiReportService.ts` (`loadReport`) reads the entire `ActivityEvent` log into one array with no limit or paging. At the 1M-row volume one admin request can exhaust the Node heap. The 47-G2 harness measures time, not memory, so it does not cover this. Moved out to ENH-47-KPI-MEMORY on 2026-12-23 (owner direction: non-blocking items move out with a record). Not an AC; the Moved-out records below carry it.

### Follow-ups (non-blocking)

All recorded in [docs/planning/enhancements.md](../../planning/enhancements.md) under ENH-AUDIT-FOLLOWUPS (2026-12-23). None blocks the close.

1. **L1 (low).** `apps/backend/scripts/dev/seed-srs-fit-fixtures.ts:47`: `buildSrsFitFixtureRows` is unexported and untested (row shape and the 21-day window).
2. **L2 (low).** `apps/backend/tests/integration/nest/route-parity.test.ts`: the admin KPI route `GET /v1/admin/telemetry/kpis` is absent from the route-parity ledger.
3. **L3 (low, rule drift).** `.claude/rules/backend-error-messages.md` documents the error body as `{error, code}`; the Nest envelope is `{code, message, requestId}`. The rule file is not edited by this docs run; it is recorded for the rule owner.
4. **L4 (low).** `apps/backend/scripts/dev/fit-srs-params.ts:52-53` and `apps/backend/scripts/verify/query.ts:85-89` print raw error text. Pass it through `redactChildOutput` (`apps/backend/scripts/database/redact-child-output.ts`), as `apps/backend/scripts/database/migrate-test-db.ts` does.
5. **L5 (low).** `apps/backend/scripts/database/run-against-test-db.ts:46`: spawns with `shell: true` and a joined argv. The input is developer-supplied only.
6. **L6 (low, accepted for now).** Four integration suites rely on the `tests/setup.ts` binding only: `apps/backend/tests/integration/nest/auth-guards-parity.test.ts`, `apps/backend/tests/integration/pinyin-phonemes-seed.test.ts`, `apps/backend/tests/integration/study-tags-seed.test.ts` and `apps/backend/tests/integration/word-hsk-level-seed.test.ts`. Accepted because `apps/backend/vitest.integration.config.ts` sets `LOAD_ROOT_ENV: "true"` today.

### Surface table (re-opened at close)

| Surface                                                          | Outcome                                                                                                                                                      |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `docs/architecture.md`                                           | verified: no telemetry or epic-47 reference; no change needed                                                                                                |
| `README.md`, `apps/frontend/README.md`, `apps/backend/README.md` | verified: no telemetry or epic-47 reference; no change needed                                                                                                |
| `docs/knowledge-base/`, `docs/guides/`                           | verified: no telemetry or epic-47 reference in either; the spine canary count in `docs/guides/design/spine-usage.md` corrected 170 to 172 at the first close |
| `docs/coverage.md` and generated `docs/README.md`                | regenerated by `npm run generate:system-map` at the close commit; `check:system-map` PASS                                                                    |
| `apps/backend/docs/design.md`                                    | corrected at the close: 29 modules in the tree, `covers` list and counts (story 47-G6)                                                                       |
| `apps/frontend/src/features/telemetry/docs/design.md`            | new at the close: the telemetry feature design doc (story 47-G6)                                                                                             |
| epic and story docs (`docs/epics/epic-47/`)                      | story docs status set at the close (47-G3 deferred; 47-G6 completed); README status, stories table and AC ticks updated at close                             |
| `.claude/rules/`                                                 | verified: no rule changed on this branch                                                                                                                     |

### Truth-check (measured at close)

- Endpoint `GET /v1/admin/telemetry/kpis` matches `ROUTE_PATTERNS.adminTelemetryKpis` in `packages/shared-constants/src/index.js` and the `@Controller("v1/admin/telemetry")` + `@Get("kpis")` pair in `apps/backend/src/modules/telemetry/nest/telemetry-kpi.controller.ts`.
- Route constant `admin_telemetry_kpis` = `/admin/telemetry` in `apps/frontend/src/shared/constants/paths.ts`.
- Error `LOAD_ERROR` / "Failed to load telemetry KPIs" in `apps/backend/src/modules/telemetry/nest/telemetry-kpi.controller.ts`.
- `User.isAdmin` present in `apps/backend/prisma/schema.prisma`.
- `PIVOT_MASTERED_SPOKEN_MIN` is `300` in `apps/backend/src/config/gate-thresholds.ts`, load-time band [200, 300].
- Modules: `apps/backend/src/modules/telemetry/` exists (no `docs/` folder); `apps/frontend/src/features/telemetry/` exists, with its design doc `docs/design.md` written at this close.
- Backend module count: 29 directories under `apps/backend/src/modules/` (re-measured 2026-12-22).
- Links: `check:doc-links` ok, 127 pinned, 0 new.

### Surface and AC check, 2026-12-23

Manual epic-close check (step 4). Each surface this README names was grepped in the tree on 2026-12-23. No AC was ticked in this run; each existing tick was checked against the evidence it names.

| Surface named                                                                                                                  | Grep evidence                                                                                                                                                                                         | Result              |
| ------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- |
| `GET /v1/admin/telemetry/kpis`                                                                                                 | `packages/shared-constants/src/index.js:58` (`adminTelemetryKpis`); `apps/backend/src/modules/telemetry/nest/telemetry-kpi.controller.ts:23,28` (`@Controller("v1/admin/telemetry")`, `@Get("kpis")`) | exists, matches     |
| Route `/admin/telemetry` (constant `admin_telemetry_kpis`)                                                                     | `apps/frontend/src/shared/constants/paths.ts:67`                                                                                                                                                      | exists              |
| `LOAD_ERROR` and "Failed to load telemetry KPIs"                                                                               | `apps/backend/src/modules/telemetry/nest/telemetry-kpi.controller.ts:20-21`                                                                                                                           | exists              |
| `KpiReport` type                                                                                                               | `packages/shared-types/src/telemetry-kpi.ts`                                                                                                                                                          | exists              |
| `TelemetryReadRepository.ts` (read-only `$queryRaw`)                                                                           | `apps/backend/src/modules/telemetry/repositories/TelemetryReadRepository.ts`                                                                                                                          | exists              |
| `PivotLearnerStateReader` (story 47-12)                                                                                        | `apps/backend/src/modules/pivot/services/PivotLearnerStateReader.ts`, exported through `apps/backend/src/modules/pivot/index.ts`                                                                      | exists              |
| `PathTransitionEvent` writer (carry-forward (c))                                                                               | `apps/backend/src/modules/bridge/repositories/BridgeRepository.ts:186` (`tx.pathTransitionEvent.create`)                                                                                              | exists              |
| `PIVOT_MASTERED_SPOKEN_MIN` = 300 (carry-forward (k))                                                                          | `apps/backend/src/config/gate-thresholds.ts:38`                                                                                                                                                       | exists              |
| Scripts named in the stories (`db:test:run`, `db:test:migrate`, `test:integration`, `test-storybook`, `script:fit-srs-params`) | `apps/backend/package.json` (first four and `script:fit-srs-params`); `apps/frontend/package.json` (`test-storybook`); `apps/backend/scripts/verify/kpi-volume-harness.ts` (volume harness)           | exist               |
| `TEST_DATABASE_URL` (variable name only)                                                                                       | `apps/backend/tests/setup.ts`, `apps/backend/tests/integration/helpers/db.ts`, `apps/backend/scripts/database/test-database-target.ts`; no env file was read                                          | exists              |
| Module and feature counts                                                                                                      | `apps/backend/src/modules/`: 29 directories; `apps/frontend/src/features/`: 29 directories                                                                                                            | 29 and 29, measured |
| Migration `20261222140000_add_user_is_admin` (carry-forward (p))                                                               | `apps/backend/prisma/migrations/20261222140000_add_user_is_admin`                                                                                                                                     | exists              |

AC ticks: AC1 to AC5 are ticked and each names evidence that exists in the tree above and in the story docs. AC1 keeps its open wording note (owner confirmation of the week-2 reading), which this run does not change.

### Moved-out records (2026-12-22, owner decisions)

Each item keeps its home and its blocking impact. None of these blocks epic 48 under the "31-47 complete" rule: completed epics count as complete. Moved-out ids are registered in [docs/planning/enhancements.md](../../planning/enhancements.md).

- **ENH-47-SWITCH — switch real-row check (DONE 2026-12-25, story 47-G3; the text below is the 2026-12-22 record).** Moved out of story 47-G3 (criteria 2 and 3) and of the epic 47 fixture-only label. Dated 2026-12-22 by owner decision, the approved fallback (close-all proposal, item 3). What is not done: a bridge confirm writes a `PathTransitionEvent` on the disposable test branch and the switch metric reads it back; the fixture-only label is removed after that. What is done: the 41-9 suite passes 12 of 12 (in-memory); the telemetry read adapter passes 8 of 8 on seeded `PathTransitionEvent` rows on the test branch. Re-entry: a DB-backed bridge-confirm integration test, as a named enhancement. Commit subject note: commit `21078447` (`test(epic-47): verify switch metric reads real PathTransitionEvent rows`) is historical and was not rewritten. Its subject overstates the test: story [47-G3](story-47-g3-switch-metric-evidence.md) shows the rows are seeded with `createMany`, not written by a bridge confirm, so the test proves the read path only.
- **ENH-REPO-STATES-401 — repo-wide `states[]` and 401 wording.** Carry-forwards (m) and (n) and item E. Dated 2026-12-22 by owner decision (close-all proposal, item 5). What moved: `states[]` absent from every `.github/page-inventory.json` entry (epics 36, 43 and 49 still design states under the epic template), and the shared auth-guard 401 message wording. Epic 47's own page entry needs no `states[]`. Owner: the repo owner.
- **ENH-47-KPI-MEMORY — whole-log KPI read holds the full log in memory (backend audit M1).** Dated 2026-12-23, owner direction (non-blocking items move out with a record). What moved: `KpiReportService.loadReport` reads the whole `ActivityEvent` log into one array with no limit or paging, so one admin request at the 1M-row volume can exhaust the Node heap. What is not done: a paged or streamed read, and a memory measurement; the 47-G2 harness measures time only. The p95 time gate (carry-forward (b)) is unaffected. Re-entry: a paged or streamed read in `KpiReportService`, with a memory check in the volume harness. Registered in [docs/planning/enhancements.md](../../planning/enhancements.md).
- **ENH-AUDIT-FOLLOWUPS — backend audit low findings L1 to L6.** Dated 2026-12-23, owner direction (non-blocking items move out with a record). What moved: the six low findings in the Follow-ups list above, each with its file. None is an AC; none blocks the close. Re-entry: a backend-hygiene pass that clears the list, or the rule-owner update for L3. Registered in [docs/planning/enhancements.md](../../planning/enhancements.md).
- **Item F (backend design doc module count) and item I (telemetry feature design doc)** are not moved out: both are written at this close (story 47-G6).
- **Item B (volume gate)** is closed by the owner threshold and the measured run (story 47-G2). The index is not added; if the threshold is tightened later, the index request goes to epic 32.

### Open items found at close

Each row records the new home and the blocking impact. The epic 40 status question is closed by owner answer 1A (2026-12-22).

| Item                                                       | Status at this close                                                                                                 | Later epics blocked | Who decides                              |
| ---------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- | ------------------- | ---------------------------------------- |
| A. Pivot KPIs need learner-state read adapter              | CLOSED: story 47-12 completed (ebdd835e); integration 2 of 2                                                         | None                | Owner (reopen answer)                    |
| B. Whole-log KPI read                                      | CLOSED: owner threshold p95 <= 40 s at 10^6 rows, measured p95 29958 ms PASS (story 47-G2); index stays with epic 32 | None                | Owner (threshold); epic 32 owner (index) |
| C. Switch metric fixture-only                              | DONE 2026-12-25: ENH-47-SWITCH (story 47-G3 completed)                                                               | None by AC          | Owner (approved fallback)                |
| D. ADR-06 source missing                                   | CLOSED: clause text recorded in epic 48 `## Decisions` (owner answer 4A)                                             | None                | Repo owner                               |
| E. states[] repo-wide; 401 wording                         | MOVED OUT: ENH-REPO-STATES-401                                                                                       | None by AC          | Repo owner                               |
| F. backend/docs/design.md 23 of 29 modules                 | CLOSED: corrected to 29 (story 47-G6)                                                                                | None                | Done                                     |
| G. Epic 40 status discrepancy                              | CLOSED by owner answer 1A (2026-12-22): roadmap row 40 set to completed to match its file; no epic reopened          | None                | Owner (answer 1A)                        |
| H. Bridge migration 20261220130000 rolled back, not re-run | CLOSED 2026-12-22 by owner answer 5A: read-only bridge check PASS on dev (tables and column counts match)            | None                | Owner (answer 5A)                        |
| I. Telemetry feature design doc has no owner               | CLOSED: `apps/frontend/src/features/telemetry/docs/design.md` written (story 47-G6)                                  | None                | Done                                     |

**Owner move, 2026-12-22.** The earlier owner move of items A, B, D and I to epic 48 is superseded for A by the reopen of epic 47 (story 47-12 is in 47). Items B, D and I are closed or recorded as above. The "31-47 complete" acceptance is recorded in epic 48 `## Decisions`.

**Item H, read-only bridge check (CLOSED, 2026-12-22, owner answer 5A):** read-only assertion run against the dev database through `npx prisma db execute` with a DO block that asserts tables `PathTransitionEvent` and `BridgeQueueItem` exist with the expected column counts (10 and 8). Result: **BRIDGE CHECK PASS**. The block raises on purpose and rolls back; no writes were made.

Open flags:

1. `epic-41.md` header says `epic-status: completed`. Resolved 2026-12-22: the roadmap row for 41 reads completed.
2. The telemetry integration test passing 8 of 8 while migration `20261220130000` is rolled back: verified under item H. The bridge check passed, so the flag is closed.
3. Epic 48's "31-47 complete" rule includes completed-with-gaps epics. Resolved by owner answer 3A (2026-12-22); epics 45 and 47 are now `completed`, so the rule is met without the answer's gap-counting clause.

#### Open at final review (2026-12-22), status at close

1. **HIGH** (`apps/backend/scripts/verify/query.ts` timestamp parsing): fixed in `f4640564` (story 47-G4). The timezone test passes 6 of 6.
2. **MEDIUM** (`apps/backend/tests/integration/helpers/db.ts` header naming `.env.test`): fixed by `eedb64cf`; the header names `TEST_DATABASE_URL`. No `.env.test` remains under `apps/backend`.
3. **LOW** (pivot adapter row in `docs/planning/epics-25-49.md`, owner "epic 40"): already corrected; the roadmap row names epic 47 and story 47-12.
4. **LOW** (integration-run rows naming the database variable in this README and the verification artifact): corrected to `TEST_DATABASE_URL` at this close.
5. **Scope note, OPEN, owner decision:** the epic 47 branch history (about 55 commits) is not cleaned up. Option B (rewrite, force-push) is the owner's call; nothing is rewritten by this close.

Closed at this close, 2026-12-22. Status `completed`. Open items: item 5 above (owner decision, not an AC), the named limitation in carry-forward (r), and the AC1 wording note.

## Design note (UI epics only)

UI scope: `reports` archetype, one internal metrics surface at `/admin/telemetry` (constant `admin_telemetry_kpis`, added in 47-10). Chrome and anatomy follow the `reports` archetype in `docs/guides/design/page-archetypes.md`: header (title h1, date-range filter), summary (headline figures), tables (one table per question). The page composes `AppLayout` -> `PageShell` -> `PageHeader` -> `PageStack` -> `PageGrid`. The `.github/page-inventory.json` entry is added in 47-10. The built feature is described in `apps/frontend/src/features/telemetry/docs/design.md` (written at this close).

Resolved against spine (`spine://components/{name}`); the barrel `src/shared/components/index.tsx` is not used. Import spine components directly from `@coji831/spine-react`.

| Surface element                  | Component (spine export)                                     | States                                                                                                |
| -------------------------------- | ------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------- |
| Page header, export action       | `Button` (spine)                                             | default, hover, focus-visible, active, disabled (offline or report not loaded), loading, empty, error |
| Headline KPI tiles               | `Card` + `Skeleton` (loading)                                | loading (`Skeleton`), default, empty (`Empty`), error (`Alert`)                                       |
| Metric tables (one per question) | `DataTable` (spine organism, `spine://components/DataTable`) | default, hover, focus, pressed, disabled; loading (its own spinner), empty, error                     |
| Insufficient-data marker         | text (em-dash and "Insufficient data")                       | default (text, not colour alone)                                                                      |
| Guest caption (admins only)      | `Alert` tone info                                            | default                                                                                               |
| Empty report                     | `Empty`                                                      | default                                                                                               |
| Error                            | `Alert` tone error with "Try again"                          | default, focus-visible (retry)                                                                        |

Rules: no hardcoded colour, spacing, font size or `z-index`; every value reads a `var(--token)`. Tables use real table semantics (`DataTable` caption required). Filter changes do not move focus. Charts are out of v1, so no colour-only encoding arises. Spine has no chart primitive: a chart is a spine change and is not built locally.

---

Back to the index: [Epic Plan 25-49](../../planning/epics-25-49.md)
