---
purpose: "Epic 47 pack: Telemetry & KPIs — week-2 registered retention, pivot churn, switch adoption, speaking-guardrail and CR/PS compliance, computed from the activity log on fixtures."
status: completed-with-gaps
last-verified: 2026-12-22
type: planning
---

# Epic 47: Telemetry & KPIs

**Status:** completed-with-gaps

Binding text: [`docs/planning/epics/epic-47.md`](../../planning/epics/epic-47.md) (wins on conflict). Roadmap: [Epic Plan 25-49](../../planning/epics-25-49.md).

## Goal

Make the product's own claims measurable: the north star (registered retention), the pivot's churn effect, whether learners switch paths, and whether the speaking guardrail is obeyed. Everything is read from the append-only activity log (Epic 32), so there is one write path and one retention rule. 47 adds no write path.

## Scope

**In:**

- North star: week-2 registered retention (days 8 to 14 after `account_registered`), with no guest telemetry. Stories 47-1 and 47-3.
- Pivot instrument: clean-hanzi adoption around `PIVOT_MASTERED_SPOKEN_MIN`, the reveal-tap rate (`pinyin_reveal_logged`) and the month 3-4 churn cohort keyed on pivot state. Story 47-4.
- Switch instrument: completed switches counted from `PathTransitionEvent` rows, on fixtures. Story 47-5.
- Guardrail compliance: weekly speaking minutes against the per-learner target, and the two-consecutive-zero-output-week flag. Story 47-6.
- Composition sanity: served mix against intended bands over fixture composed queues. Story 47-7.
- CR-01 to CR-06 and PS-01 to PS-06 compliance rows from fixture events and state; a missing row fails the export. Story 47-8.
- The KPI endpoint, the `KpiReport` type, and the internal reports page. Stories 47-9 and 47-10.
- The verification artifact with the retention definition, the taxonomy assertion and the empty-cohort test. Story 47-11.

**Out:**

- CSAT and NPS surveys: not v1.
- An admin analytics console beyond the single reports surface: not v1 (C9, the S-12B admin console).
- Funnel capture for guests: not v1 (O3). Guest rows are written only with consent (T12), and 47 reads none.
- A third-party analytics vendor: not v1.
- A chart primitive on the reports page: not v1. Spine has no chart primitive; a chart is a spine change (see the Design note).
- Any new event type or any change to the write path: not v1 (clause 7). 47 reads 32's union only.

**Edge cases (named for the stories that own them):**

- Guest: guest activity is never counted; the caption "Registered learners only; guest activity is not counted" is shown only to signed-in admins (47-9, 47-10).
- Empty: a zero denominator returns value 0 with `insufficient: true` (47-1); an empty pivot cohort returns 0, not an error (47-4).
- Error: the KPI endpoint failure returns `LOAD_ERROR` with the message "Failed to load telemetry KPIs" (47-9); the page shows the error state (47-10).
- Loading: the table shows `DataTable`'s own spinner; KPI tiles show `Skeleton` (47-10).
- Offline: not applicable to the read path beyond the error state; the reports page is an admin read, not a learner write.

## Seam contracts

- `KpiReport` type in `packages/shared-types` — the report shape: retention, pivot, switch, guardrail, composition and compliance sections, each with a value, an `insufficient` flag where the denominator can be zero. Owner: 47-9. Consumer: 47-10.
- `GET /v1/admin/telemetry/kpis` — admin-guarded (owner default), `{success, data}` envelope, error code `LOAD_ERROR`, message "Failed to load telemetry KPIs". New `ROUTE_PATTERNS` entry; it does not exist yet. Owner: 47-9. Consumer: 47-10. 48 owns the `/v1/admin/*` guard matrix over it.
- Read-only repository methods over `ActivityEvent` and `PathTransitionEvent` (Prisma models; no writes). Owner: 47-3. Consumers: 47-1, 47-4, 47-5, 47-6, 47-8.
- Frontend route `/admin/telemetry`, constant `admin_telemetry_kpis` in `apps/frontend/src/shared/constants/paths.ts` (the constant does not exist yet; added in 47-10). Owner: 47-10.
- No new event and no new write route. Event names are members of `ACTIVITY_EVENT_TYPES` (`packages/shared-types/src/index.ts`, schema at `apps/backend/src/modules/activity/schemas/activity-event.schema.ts`): `account_registered`, `speaking_session_logged`, `speaking_zero_output_flagged`, `review_rating`, `pinyin_reveal_logged`.

## Stories

| #     | Story                                                     | Status    | Commit   |
| ----- | --------------------------------------------------------- | --------- | -------- |
| 47-1  | Metric definitions and pure functions (week-2 retention)  | completed | 59efb899 |
| 47-2  | Taxonomy assertion and withdrawn-name absence             | completed | bf750b84 |
| 47-3  | Read adapters over ActivityEvent and PathTransitionEvent  | completed | 50728348 |
| 47-4  | Pivot metrics: adoption, reveal-tap rate, churn cohort    | completed | 7b3f6488 |
| 47-5  | Switch adoption from PathTransitionEvent (fixture-only)   | completed | 75817e68 |
| 47-6  | Guardrail compliance: weekly minutes and zero-output flag | completed | e14799e1 |
| 47-7  | Composition sanity over fixture composed queues           | completed | ee702e36 |
| 47-8  | CR-01..06 and PS-01..06 compliance rows                   | completed | becde9e2 |
| 47-9  | KPI endpoint and KpiReport type (admin-guarded)           | completed | 3a073e9e |
| 47-10 | Reports page at /admin/telemetry (archetype reports)      | completed | cfee5bff |
| 47-11 | Verification artifact (retention, taxonomy, empty cohort) | completed | 61105185 |

Fix commits on the branch: `a18fb50f` (clears red backend tests for 47-1 to 47-9) and `494f545e` (review fixes for the 47-10 reports page).

Story docs: `story-47-N-<short>.md` beside this README.

## Acceptance criteria

These are the binding AC from `docs/planning/epics/epic-47.md`, restated. Clause-7 corrections are recorded there.

- [x] **AC1.** Week-2 registered retention is computable from committed events alone: `account_registered` (Epic 32's taxonomy) plus the existing activity events. The definition is in the verification artifact, not only in code. Verified by 47-1 and 47-11.
- [x] **AC2.** Every event this epic names is emitted from Epic 32's single write path as a member of the `ActivityEvent` union (the guardrail events are emitted by Epic 37). A test asserts no feature writes its own event type outside the taxonomy, and the metric queries run on fixture events. Verified by 47-2 and 47-3. `track_preference_selected` and `track_switch_intent` are withdrawn and absent from all queries.
- [x] **AC3.** Guest activity leaves no server-side event rows without consent (T12 holds). Verified by 47-3 (guest rows excluded from every read).
- [x] **AC4.** The cohort query for pivot churn returns a number on seeded fixtures, and returns zero rather than an error when the cohort is empty. Verified by 47-4 and 47-11.
- [x] **AC5.** The six CR and six PS compliance rows are computed from fixture events and state and reported; a missing row fails the report export. Verified by 47-8 (explicit test).

## Deferrals

- CSAT and NPS surveys -> not v1 (out of the epic's Boundary NON-GOALS; research MVP-16 lists them, deliberately deferred).
- Admin analytics console (S-12B) -> not v1 (C9). The single reports surface in 47-10 is the v1 scope.
- Guest funnel capture -> not v1 (O3). Guest rows only with consent (T12).
- Third-party analytics vendor -> not v1.
- Chart on the reports page -> not v1 (spine has no chart primitive; a chart is a spine change). v1 is tables and tiles.
- `PathTransitionEvent` writer (Epic 41 committed model) -> epic 41. PathTransitionEvent writer exists at `apps/backend/src/modules/bridge/repositories/BridgeRepository.ts:186` (`createTransition`, inside the bridge confirm transaction). Epic 41 is not closed; the switch metric stays labelled fixture-only until 41 closes. Owner: epic 41.
- Zero-output flag emitter (cron or request path) -> epic 37 owns the emission; 47-6 reads fixtures.
- Fast Casual composer owner: epic 35 (weighted composition, 80/20/0 bands, LoopPreview). Epic 38 owns the fast_casual adapter only. Source: docs/planning/epics-25-49.md rows 35 and 38. CLOSED (2026-12-22).

### Carry-forwards at close (status as of 2026-12-22; owners named)

- (a) **open.** Pivot KPIs `cleanHanziAdoption` and `pivotChurnCohort` report insufficient in production until a learner-state read adapter ships. Owner accepted. Linked to the roadmap row "Learner-state read adapter for pivot KPIs" (owner epic 48, status deferred, no story yet) in `docs/planning/epics-25-49.md`. Until then the two pivot tiles stay insufficient: true in production.
- (b) **open.** The KPI aggregate reads the whole activity log per request. The query is O(log volume) and must stay behind the admin guard until measured. Index owner: epic 32 (no index is committed in 47). Volume threshold owner: the epic 48 release gate.
- (c) **open.** The switch metric is fixture-only in 47. Correction recorded at close: a `PathTransitionEvent` insert exists in code at `apps/backend/src/modules/bridge/repositories/BridgeRepository.ts:186` (`createTransition`, inside the bridge confirm transaction), so "no committed writer" is withdrawn. Epic 41 is not closed, and 47 keeps the label until 41 closes. Owner: epic 41.
- (d) **decided.** Guardrail target: unit is hours (`weeklyStudyHours` on PhaseGate, Int nullable, values 7/5/3/2, no default); floor 120 minutes; test "treats weeklyStudyHours as hours" (commit `2fab7d16`).
- (e) **CLOSED (decided 2026-12-22, same-transaction).** `review_rating` is written inside the SRS write transaction at `apps/backend/src/modules/review/services/ReviewService.ts:752` through `recordWithin(tx)`. Epic 32 was updated to match in the epic 32 commit (scope bullet, AC1, AC4, BR pre-answers, and `## Decision 2026-12-22: review_rating write path`). Epic 48's release-gate exception is closed: lines 30 and 80 of `epic-48.md` now carry the `review_rating` exception (owner acknowledgement in epic 48 `## Decisions`, 2026-12-22).
- (f) **closed (2026-12-22).** Epic 48 reconciles `User.isAdmin` (added in 47-9) with the Minimal RBAC `User.role`: `Role model (reconciled 2026-12-22)` in epic 48's RBAC section, with owner acknowledgement in epic 48 `## Decisions`.
- (g) **closed.** Telemetry no longer imports the activity barrel for `TAXONOMY_ONLY_EVENT_NAME`; the constant moved to shared-types (commit `bf589408`).
- (h) **closed.** `isAdmin` is on `GET /me` (commit `03e13aa1`) and the frontend route `/admin/telemetry` is behind an admin route guard (commit `c8263f3d`). The API admin guard stays the enforcement point.
- (i) **closed as recorded.** CR-02, CR-03, CR-04, CR-05 and PS-06 are recorded in story 47-8 as named limitations, where the implementation differs from the research clause. The research pack is not in this repository, so the definition text was not re-read in this run (see story 47-8).
- (j) **closed (2026-12-22, owner-reported run).** The telemetry integration test passed 8 of 8 on the dev branch database after migrations `20261222120000`, `20261222130000` and `20261222140000` were applied and `20261220130000` was marked rolled back. Owner item: confirm the bridge migration's schema is in the dev database (see Open items found at close).
- (k) **closed (2026-12-22).** `PIVOT_MASTERED_SPOKEN_MIN` value is decided: `300` in `apps/backend/src/config/gate-thresholds.ts`, inside the band [200, 300]. Fast Casual composer owner: epic 35 (closed; see Deferrals).
- (l) **closed.** The admin caption is a client gate, not a server gate: `TelemetryReportView` renders it from an `isAdmin` prop, which the page derives from the auth user's `isAdmin` (received from `GET /me`, commit `03e13aa1`). The API `AdminGuard` enforces the data; the caption only hides UI.
- (m) **open.** Frontend audit: `states[]` is absent from every `.github/page-inventory.json` entry. Epic 47's own entry needs no `states[]`, because the schema has no `states` field (verified). The repo-wide gap stays open. Owner: the repo owner.
- (n) **open.** Backend audit: the shared auth-guard 401 message wording is a shared convention and was not changed in 47. Owner: the repo owner (shared convention).
- (o) **closed (owner decision: fail closed).** Refresh rejects every soft-deleted user, not only admins (commit `97426339`). `getProfileWithRole` returns `isAdmin` false for a soft-deleted profile (commit `980519b0`). The decision is recorded in Owner decisions below and in the verification artifact.
- (p) **closed (2026-12-22, owner-reported run).** `apps/backend/tests/integration/nest/auth-parity.test.ts` passed 17 of 17 on the dev branch database after migration `20261222140000_add_user_is_admin` was applied. Before that, 10 of 17 failed because the migration was not applied to the test database.
- (q) **CLOSED by owner answer 4A (2026-12-22).** The ADR-06 clause text is recorded in epic 48 `## Decisions` ("ADR-06 clause, recorded in repo"). The text below is the 2026-12-22 search record, kept for history. ADR-06 supersession note for the `review_rating` exception. Search run on 2026-12-22: `Grep` for `ADR[ -_]?0?6\b|ADR06` (case-insensitive) across the whole repo returned five files (`docs/epics/epic-47/README.md`, `docs/epics/epic-47/verification-artifact-47-1.md`, `docs/planning/epics/epic-32.md`, `docs/planning/epics-25-49.md`, `docs/planning/epics/epic-48.md`), and `Grep` for `ADR` under `docs/business/research/` returned no matches. No standalone ADR-06 text exists in the repo, so no supersession note can be written at its source. The research pack is not in this repository. Epic 32 line 107 names "the ADR-06 source in the research docs" as still needing the note; that source is absent. Owner: the repo owner, who holds the research pack. Until the source is supplied, the operative reference is the epic 32 decision `## Decision 2026-12-22: review_rating write path`.

## Owner decisions (recorded)

The owner delegated these items; the recommendation below was taken and is recorded here.

- **Owner answers, 2026-12-22 (1A to 7A).** Recorded here as the owner acknowledgement, then applied to epic 48 `## Decisions`: 1A item G closed (roadmap row 40 set to completed to match its file; pivot adapter stays in 48); 2A the 12 named gaps of epic 45 are taken over by 48; 3A completed-with-gaps counts as complete for the "31-47 complete" rule and the gaps of 45 and 47 move into 48; 4A ADR-06 clause recorded in 48 (carry-forward (q) closed); 5A item H stays open as an owner action, no change in 48; 6A epic 41 closes before 48 starts (item C); 7A the pivot adapter story is planned in 48, not before.
- **review_rating write path.** The same-transaction write (`ReviewService.ts:752`, `recordWithin(tx)`) is authoritative. Epic 32's AC4 and ADR-06 ("async after commit") are stale. 47 does not change the write path.
- **Epic 48 telemetry gate (recommendation, not applied to binding text).** `docs/planning/epics/epic-48.md` lines 30 and 80 say all telemetry is non-blocking. Per epic 32's `## Decision 2026-12-22: review_rating write path`, `review_rating` is the one blocking telemetry event (its insert sits in the SRS transaction; trade-off stated there). Recommended wording: "telemetry is non-blocking (async, never fails or slows a request), except `review_rating`, which is written inside the SRS transaction per epic 32's 2026-12-22 decision." The epic 48 binding text was left unedited; the owner acknowledges this change before it is applied there. Owner: epic 48 owner, on acknowledgement. **Correction note for Epic 32 to own:** record the same-transaction write as the current behaviour in epic 32's own file. 47 does not edit `epic-32.md`.
- **Verification artifact location.** `docs/epics/epic-47/verification-artifact-47-1.md`, committed. The repo-root `verification-artifacts/` directory is gitignored, so it is rejected: an artifact that the repo does not track would not survive as a record.
- **Metric name.** "week-2 registered retention" (days 8 to 14 after `account_registered`). D5 is cited only as the decision id.
- **Active in week 2.** Any `ActivityEvent` on days 8 to 14 after `account_registered`. No launch gate. The 10% cohort's week-1 retention is recorded as the baseline.
- **KPI endpoint guard.** Admin-guarded at `GET /v1/admin/telemetry/kpis`.
- **UI scope.** v1 is tables and tiles only, no chart. The guest caption "Registered learners only; guest activity is not counted" is shown only to signed-in admins. Table loading uses `DataTable`'s own spinner; `Skeleton` is used for KPI tiles.
- **review_rating write path, owner acknowledgement (2026-12-22).** The owner delegated the AC1 / AC4 / ADR-06 conflict and chose option A: the write stays inside the SRS transaction (`ActivityService.recordWithin(tx)`, `ReviewService.ts:752`). Epic 32's scope bullet, AC1, AC4 and BR pre-answers were corrected to match in the epic 32 commit, and a `## Decision 2026-12-22: review_rating write path` section records the reason and trade-off. Epic 47's `epic-47.md` stale "never same-tx" wording was corrected. Epic 48's release-gate exception was recorded 2026-12-22 (epic 48 lines 30 and 80, `## Decisions`).

### Gap decisions recorded at close (2026-12-22)

Each item cites the commit that carries it. Items marked "behaviour change" need a reviewer's sign-off.

- **Guardrail target unit and floor (decided).** Unit is hours: `weeklyStudyHours` on PhaseGate (Int, nullable, values 7/5/3/2, no default). Floor 120 minutes. Test "treats weeklyStudyHours as hours", commit `2fab7d16`. Carry-forward (d).
- **PIVOT_MASTERED_SPOKEN_MIN (decided).** Value `300`, kept in `apps/backend/src/config/gate-thresholds.ts`, inside the load-time band [200, 300]. Carry-forward (k).
- **Fast Casual composer owner (closed 2026-12-22, owner epic 35).** `docs/planning/epics-25-49.md` names epic 35 for weighted composition and the 80/20 split (its `LoopPreview` contract), and epic 38 for the `fast_casual` adapter. The roadmap names no single composer owner, so the owner is recorded as epic 35 and the question stays open.
- **Shared types constant (closed).** `TAXONOMY_ONLY_EVENT_NAME` moved to shared-types, commit `bf589408`. Carry-forward (g).
- **isAdmin on /me and the admin route guard (closed).** Commits `03e13aa1` and `c8263f3d`. Carry-forwards (h) and (l). Behaviour change for review: the admin route guard on `/admin/telemetry`, and the AuthContext refetch of `/auth/me` after login and register.
- **Refresh rejects soft-deleted users (closed, owner decision: fail closed; behaviour change for review).** Commit `97426339`: `AuthService.refresh` rejects a refresh for every soft-deleted user, not only admins. Carry-forward (o) closed.
- **isAdmin fails closed for soft-deleted profiles (closed).** Commit `980519b0`: `getProfileWithRole` returns `isAdmin` false when the profile is soft-deleted.
- **AuthContext login and register (closed).** Commit `da6b6592`: the login body is no longer cast to a user; `isAdmin` is false when `/auth/me` fails after login. The refetch of `/auth/me` after login is recorded as a behaviour change for review.
- **Dead code removed (closed).** Commit `74b595c2` removes the unused `getUserById` from the auth service; commit `040d305e` removes the unused activity barrel re-export of `TAXONOMY_ONLY_EVENT_NAME`.
- **Repo-wide `states[]` (open, owner repo owner).** Epic 47's entry needs no `states[]`: the schema has no `states` field (verified). Carry-forward (m) stays open for the repo.
- **CR/PS rows (recorded).** CR-02, CR-04, CR-05 and PS-06: named limitation, implementation differs (see story 47-8). CR-03 "next tier unlocks": named limitation, not implemented; the nudge never locks a tier. Carry-forward (i) closed as recorded.
- **WordPopover race (fixed).** Fixed with an awaited `waitFor` in the test, commit `b506c887`. Not added to `known-failures`.
- **Storybook gate (PASS).** `npm run test-storybook --workspace=@mandarin/frontend`: 64 files, 280 tests. Recorded in the close table as gate 7.
- **Switch metric (correction).** The earlier "no committed writer" statement is withdrawn. A `PathTransitionEvent` insert exists at `apps/backend/src/modules/bridge/repositories/BridgeRepository.ts:186`, inside the bridge confirm transaction. Epic 41 is not closed, so the switch metric stays labelled fixture-only.

### Cross-epic recommendations (not applied: owner acknowledgement required)

The binding epic files (`docs/planning/epics/epic-NN.md`) change only to flip `epic-status`. The owner's acknowledgement of each change below is needed before anyone edits the file. This run records the recommendation and leaves the binding text unchanged.

- **Epic 32, AC4 and ADR-06 (carry-forward (e)).** Recommendation: replace "emitted asynchronously after the commit" with "written in the same transaction through `ActivityService.recordWithin(tx)` at `ReviewService.ts:752`". Conflict for the owner to decide: epic 32's AC1 says the write path is non-blocking, while the code writes inside the review transaction, so a failed record rolls the review back (test at `ReviewService.test.ts:615`). The owner must choose which holds before the text changes. Acceptance: grep finds no "async after commit" in AC4 or ADR-06, once acknowledged. Line to show under AC1 or in the ADR-06 consequences, once the owner accepts the recommendation: "Conflict with the same-transaction write in the code, owner to decide: AC1 non-blocking vs in-transaction." Status (2026-12-22): applied under the owner acknowledgement recorded in Owner decisions (option A, same-transaction); `epic-32.md` corrected in the epic 32 commit. Epic 48's release-gate exception was applied 2026-12-22 (see epic 48 `## Decisions`).
- **Epic 41, dependency note (carry-forward (c)).** Recommendation: add the line "47 reads the rows of `PathTransitionEvent` for the switch metric". Also record that the writer exists at `BridgeRepository.ts:186`, while epic 41 is not closed.
- **Epic 48, RBAC section (carry-forward (f)).** Recommendation: "role ADMIN is the source of truth and maps to `isAdmin` true; `isAdmin` is the interim flag". Epic 48's RBAC section currently names `User.role` as absent from the schema, which is accurate at HEAD for `role` but not for `isAdmin`.
- **Auth refresh (carry-forward (o), closed).** No planning epic file owns the auth refresh path, so there is no file to change. The owner decided: soft-deleted users are rejected on refresh (fail closed), implemented in commit `97426339`.
- **Epic 40, pivot adapter (carry-forward (a)).** The roadmap row is added (`docs/planning/epics-25-49.md`, not a binding epic file). The epic 40 file is not edited; epic 40 needs a story before the row can move.

### Open questions (not blocking)

- `PathTransitionEvent` writer exists at `apps/backend/src/modules/bridge/repositories/BridgeRepository.ts:186` (`createTransition`, inside the bridge confirm transaction). Epic 41 is not closed; the switch metric stays labelled fixture-only until 41 closes. Owner: epic 41.
- Exact `PIVOT_MASTERED_SPOKEN_MIN` value: the code currently reads `300` in `apps/backend/src/config/gate-thresholds.ts`, inside the load-time band [200, 300]. 47-4 asserts the band, not the value.
- Zero-output flag emitted from a cron or the request path: owned by Epic 37. 47-6 reads fixtures either way.
- `StudyQueueComposer` owner and the Fast Casual composer: the class is at `apps/backend/src/modules/study/services/StudyQueueComposer.ts:234`; the Fast Casual composer owner is epic 35 (closed 2026-12-22); epic 38 owns the fast_casual adapter only.

## Verification (at close)

Close run on branch `epic-47-telemetry-kpis`. Gates 1 to 22 were measured at HEAD `494f545e`; gates 11 and 12 were run at `fdd28bb7`, with their fixes committed through `0e7e159f`.

| #   | Gate                       | Command                                                                                                                                                 | Result                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| --- | -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | Format                     | `npm run format:check`                                                                                                                                  | PASS                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| 4   | Type-check + build         | `npm run build`                                                                                                                                         | PASS (exit 0)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| 6   | Full tests                 | `npm run test:full`                                                                                                                                     | PASS: 288 files / 2235 tests (frontend and backend) and 1 file / 16 tests (srs-core), measured at `494f545e`. The WordPopover race found later is fixed by an awaited `waitFor` (commit `b506c887`), not added to known-failures                                                                                                                                                                                                                                                                 |
| 7   | Story tests + ledgers      | `npm run check:registry-stories`, `check:module-boundaries`, `check:page-inventory`; `npm run test-storybook --workspace=@mandarin/frontend`            | PASS (page-inventory: 32 entries, 30 conform, 2 diverge). `test-storybook` PASS: 64 files / 280 tests (recorded 2026-12-22)                                                                                                                                                                                                                                                                                                                                                                      |
| -   | Telemetry integration test | `npx vitest run --config vitest.integration.config.ts tests/integration/telemetry-read-adapters.test.ts` (in `apps/backend`, needs `TEST_DATABASE_URL`) | **PASS 8 of 8** on the dev branch database (owner-reported run, confirmed by owner, 2026-12-22). Carry-forward (j) closed                                                                                                                                                                                                                                                                                                                                                                        |
| -   | Auth parity integration    | `npx vitest run --config vitest.integration.config.ts tests/integration/nest/auth-parity.test.ts` (in `apps/backend`)                                   | **PASS 17 of 17** on the dev branch database (owner-reported run, confirmed by owner, 2026-12-22). Carry-forward (p) closed                                                                                                                                                                                                                                                                                                                                                                      |
| 8   | Design lint                | `npm run design:lint`                                                                                                                                   | PASS                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| 10  | Backend type-check         | `npm run typecheck --workspace=@mandarin/backend`                                                                                                       | PASS (exit 0)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| 11  | Frontend audit skill       | `.claude/skills/frontend-audit/SKILL.md`                                                                                                                | PASS at `fdd28bb7`; fixes in `d9e3342e`. 5 findings: 4 fixed (missing component story, `logic.ts` header drift, magic multiplier now `SKELETON_TILE_SCALE`, empty-state microcopy); 1 accepted (cross-feature hook import, an existing repo pattern). Machine gates PASS: `design-audit:foundation`, `check:page-inventory`, `check:registry-stories`. Carry-forward (m)                                                                                                                         |
| 12  | Backend audit skill        | `.claude/skills/backend-audit/SKILL.md`                                                                                                                 | PASS at `fdd28bb7`; fixes in `0e7e159f`. 5 findings: 1 verified not a defect (empty learner lists return `insufficient: true`, pinned in `kpiReport.test.ts` and a service-level test); 2 fixed (`isAdmin` removed from login and register bodies; refresh null-user path tested); 2 carried forward (carry-forward (n) and carry-forward (b)). Behaviour change in `0e7e159f`: refresh ignores soft-deleted admins (`user?.isAdmin === true && !user.deletedAt`), a fail-closed auth tightening |
| 13  | Docs + AC + truth-check    | `npm run check:system-map`, `npm run check:doc-links`                                                                                                   | PASS after close fixes: map regenerated (`docs/README.md`, `docs/coverage.md`); spine canary count 170 corrected to 172 in `docs/guides/design/spine-usage.md`; doc-links ok (127 pinned, 0 new)                                                                                                                                                                                                                                                                                                 |
| 14  | Design parity              | `npm run check:design-parity`                                                                                                                           | PASS                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| 15  | Name discipline            | `npm run check:spine-parity`                                                                                                                            | PASS                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| 16  | Class catalog              | `npm run check:class-catalog`                                                                                                                           | PASS                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| 17  | Rule surface budget        | `npm run check:load`                                                                                                                                    | PASS                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| 18  | Solar parity               | `npm run check:solar-parity`                                                                                                                            | PASS                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| 19  | Content seed validation    | `validate:radical-content`, `validate:grammar-content`, `validate:chengyu-content`                                                                      | PASS (all three)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| 20  | Custom-property closure    | `npm run check:closure`                                                                                                                                 | PASS                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| 21  | Commit message             | `npm run check:commit-message`                                                                                                                          | PASS (15 checked, 0 findings, 1 warning)                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| 22  | Parity                     | `npm run test:parity`                                                                                                                                   | PASS (16 tests)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| 9   | Design audit (parked)      | `npm run design-audit:foundation`                                                                                                                       | PASS as the foundation subset (0 page-anatomy findings of 686). Gate 9 is parked (2026-12-13); recorded for reference only                                                                                                                                                                                                                                                                                                                                                                       |
| -   | Telemetry integration test | needs `TEST_DATABASE_URL`                                                                                                                               | superseded 2026-12-22: PASS 8 of 8 on the dev branch database (see the row above; carry-forward (j) closed)                                                                                                                                                                                                                                                                                                                                                                                      |
| -   | Epic close check           | `node scripts/epic-close.mjs --check --epic 47`                                                                                                         | PASS: `epic close check: 0 finding(s)` on the run after the gate 11 and 12 rows were recorded (no mandatory TBD, no unticked AC, gates 11 and 12 PASS)                                                                                                                                                                                                                                                                                                                                           |

**Open Tier 2 rows:** none. The telemetry integration test (8 of 8) and the auth-parity integration run (17 of 17) are PASS on the dev branch database (owner-reported run, confirmed by owner, 2026-12-22); the bridge schema check (item H) is PASS. Both integration files were re-run in this session on 2026-12-22 through `npx vitest --config vitest.integration.config.ts run <file>` in `apps/backend`. Neither `DATABASE_URL` nor `TEST_DATABASE_URL` is visible in the shell; the project's test runner loads `.env.local` itself. The earlier "URL unset" blocker was a shell-level check and is not a blocker. Gates 7, 11 and 12 are PASS. The epic stays `completed-with-gaps`, not `completed`, because the open carry-forwards (a), (b), (c), (m), (n) and (q), and the owner items listed under Open items found at close, are not closed. The epic 32 AC4 and ADR-06 wording and the AC1 conflict were decided 2026-12-22 (carry-forward (e), closed). Recorded at close on 2026-12-22.

### Surface table (re-opened at close)

| Surface                                                          | Outcome                                                                                                                                   |
| ---------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `docs/architecture.md`                                           | verified: no telemetry or epic-47 reference; no change needed                                                                             |
| `README.md`, `apps/frontend/README.md`, `apps/backend/README.md` | verified: no telemetry or epic-47 reference; no change needed                                                                             |
| `docs/knowledge-base/`, `docs/guides/`                           | verified: no telemetry or epic-47 reference in either; the spine canary count in `docs/guides/design/spine-usage.md` corrected 170 to 172 |
| `docs/coverage.md` and generated `docs/README.md`                | regenerated by `npm run generate:system-map`; `check:system-map` PASS. Open items below (telemetry feature docs, module count)            |
| epic and story docs (`docs/epics/epic-47/`)                      | story docs status `completed`, all ACs ticked; README status, stories table and AC ticks updated at close                                 |
| `.claude/rules/`                                                 | verified: no rule changed on this branch (`git diff main..epic-47-telemetry-kpis -- .claude/rules` is empty)                              |

### Truth-check (measured at close)

- Endpoint `GET /v1/admin/telemetry/kpis` matches `ROUTE_PATTERNS.adminTelemetryKpis` in `packages/shared-constants/src/index.js` and the `@Controller("v1/admin/telemetry")` + `@Get("kpis")` pair.
- Route constant `admin_telemetry_kpis` = `/admin/telemetry` in `apps/frontend/src/shared/constants/paths.ts`.
- Error `LOAD_ERROR` / "Failed to load telemetry KPIs" in `apps/backend/src/modules/telemetry/nest/telemetry-kpi.controller.ts`.
- `User.isAdmin` present in `apps/backend/prisma/schema.prisma`.
- `PIVOT_MASTERED_SPOKEN_MIN` is `300` in `apps/backend/src/config/gate-thresholds.ts`, load-time band [200, 300].
- Module `apps/backend/src/modules/telemetry/` exists; there is no feature folder under `apps/frontend/src/features/` for telemetry (it is an admin page under `shared/`).
- Links: `check:doc-links` ok, 127 pinned, 0 new.

### Open items found at close (not fixed here)

Each row records the new home and the blocking impact. No epic status was changed; the epic 40 status question is closed by owner answer 1A (2026-12-22).

| Item                                                                       | New home                                                                                                                                   | Later epics blocked                                                                       | Required action                                                                                     | Who decides                                                 |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| A. Pivot KPIs need learner-state read adapter                              | Epic 48, owner-confirmed 2026-12-22 (epic 40 is not reopened; story to be planned in 48)                                                   | 48 (VER-02 pivot telemetry, 10% stop signal); 41 (no AC reads pivot tiles, status item G) | 48: RESOLVE-BEFORE its release gate. 47: MOVE-INTO 40's story                                       | Owner: confirm reopen of 40. Epic 32 owner: taxonomy member |
| B. Whole-log KPI read                                                      | Epic 48 volume gate, owner-confirmed 2026-12-22 (p95 <= 1 s at 10^6 rows). Index: epic 32, unchanged                                       | 48 (release gate, 10% step)                                                               | 48: RESOLVE-BEFORE 10% step. Proposed threshold p95 <= 1 s at 10^6 rows, not yet measured           | Owner: threshold. Epic 32 owner: index                      |
| C. Switch metric fixture-only                                              | Epic 41 closes before 48 starts (owner answer 6A). Writer exists at `apps/backend/src/modules/bridge/repositories/BridgeRepository.ts:186` | 48 (needs 31-47 complete; bridge in E2E)                                                  | 48: RESOLVE-BEFORE. 41 must close with AC9 persistence and AC10 idempotency evidence                | Epic 41 owner                                               |
| D. ADR-06 source missing                                                   | Epic 48, owner-confirmed 2026-12-22 (fallback home; ADR-06 clause text recorded in the repo)                                               | 48 (AC9 ADR-06 clauses)                                                                   | 48: MOVE-INTO. Record the clause text in the repo so the test does not depend on the missing source | Repo owner: supply pack or accept fallback                  |
| E. states[] repo-wide; 401 wording                                         | Repo owner                                                                                                                                 | None by AC. Epics 36, 43, 49 still design states under the epic template                  | None. Flag only                                                                                     | Repo owner                                                  |
| F. backend/docs/design.md 23 of 29 modules                                 | Repo owner; refreshed in epic 48 close truth-check                                                                                         | None by AC (check:system-map passes with drift flagged)                                   | 48: MOVE-INTO its close truth-check                                                                 | Repo owner                                                  |
| G. Epic 40 status discrepancy (file completed, roadmap deferred, no story) | CLOSED by owner answer 1A (2026-12-22): roadmap row 40 set to completed to match its file; no epic reopened                                | None (closed)                                                                             | None. Closed by owner answer 1A                                                                     | Owner (answer 1A)                                           |
| H. Bridge migration 20261220130000 rolled back, not re-run                 | CLOSED 2026-12-22 by owner answer 5A: read-only bridge check PASS on dev (tables and column counts match)                                  | None (closed). Epic 41 and 48 inherit the verified dev schema                             | None. Closed by the bridge check PASS                                                               | Owner (answer 5A)                                           |
| I. Telemetry feature design doc has no owner                               | Epic 48, owner-confirmed 2026-12-22 (receiver, through its close criteria)                                                                 | None by AC                                                                                | 48: MOVE-INTO close criteria                                                                        | Owner: accept 48 as receiver. Repo owner writes the doc     |

**Owner move, 2026-12-22.** The owner moved items A, B (volume gate), D and I to epic 48, and accepted E and F
for 48, with the gaps of completed-with-gaps epics 45 and 47 that the "31-47 complete" rule depends on. Epic 40
is not reopened. Item G is closed by owner answer 1A (2026-12-22), not moved. The acceptance is recorded in epic 48's
`## Decisions` (2026-12-22). Epic 47's status is unchanged.

**Item H, read-only bridge check (CLOSED, 2026-12-22, owner answer 5A):** read-only assertion run against the dev database through `npx prisma db execute` with a DO block that asserts tables `PathTransitionEvent` and `BridgeQueueItem` exist with the expected column counts (10 and 8). Result: **BRIDGE CHECK PASS**. The block raises on purpose and rolls back; no writes were made. No re-application of migration `20261220130000` is needed.

Open flags:

1. `epic-41.md` header says `epic-status: completed`, while 47 says 41 is not closed; the roadmap row for 41 has no status. Reconcile with item G before 41 is treated as a dependency.
2. The telemetry integration test passing 8 of 8 while migration `20261220130000` is rolled back: verified under item H. The bridge check passed (tables and column counts match), so the flag is closed.
3. Epic 48's rule "31-47 complete" includes completed-with-gaps epics 45 and 47. Resolved by owner answer 3A (2026-12-22): completed-with-gaps counts as complete for the "31-47 complete" rule, and the gaps of epics 45 and 47 move into epic 48.

#### Open at final review (2026-12-22)

1. **HIGH**, owner: backend. `apps/backend/scripts/verify/query.ts` prints timestamps shifted by the machine timezone (raw `pg` parses `TIMESTAMP` without time zone as local time; the earlier Prisma path read them as UTC). Effect: the read helper can show wrong dates. Fix: override the `pg` type parsers for OIDs 1114 and 1082 and add a timestamp test.
2. **MEDIUM**, owner: backend. The header of `apps/backend/tests/integration/helpers/db.ts` says tests use a `.env.test` dedicated database. Current contract: `DATABASE_URL` from the root `.env.local`, shared with dev; separation later. Fix: correct the header comment.
3. **LOW**, owner: repo owner (roadmap edit). The pivot adapter row in `docs/planning/epics-25-49.md` (around line 272) still says "Owner epic 40". The owner moved it to epic 48. Fix: change the owner to epic 48 in that row.
4. **LOW**, owner: epic 47. `docs/epics/epic-47/README.md` (around line 179) and `docs/epics/epic-47/verification-artifact-47-1.md` (around line 186) still say the telemetry integration test needs `TEST_DATABASE_URL`. Current contract: `DATABASE_URL`. Fix: correct both lines to `DATABASE_URL`.
5. **Scope note**, owner: repo owner. The epic 47 branch history (about 55 commits) is not cleaned up. Decision pending from the owner (option B rewrite, force-push).

Closed at final review, 2026-12-22. Status completed-with-gaps. Open items: the five above, the named limitations, and the owner decisions listed.

## Design note (UI epics only)

UI scope: `reports` archetype, one internal metrics surface at `/admin/telemetry` (constant `admin_telemetry_kpis`, added in 47-10). Chrome and anatomy follow the `reports` archetype in `docs/guides/design/page-archetypes.md`: header (title h1, date-range filter), summary (headline figures), tables (one table per question). The page composes `AppLayout` -> `PageShell` -> `PageHeader` -> `PageStack` -> `PageGrid`. The `.github/page-inventory.json` entry is added in 47-10.

Resolved against spine (`spine://components/{name}`); the barrel `src/shared/components/index.tsx` is not used. Import spine components directly from `@coji831/spine-react`.

| Surface element                  | Component (spine export)                                     | States                                                                                                        |
| -------------------------------- | ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------- |
| Page header, date-range filter   | `FilterControls` or `Dropdown` (spine)                       | default, hover, focus-visible, active, disabled (filter pending), loading, empty, error                       |
| Headline KPI tiles               | `Box` variant item + `Badge`                                 | loading (`Skeleton`), default, empty (`Empty`), error (`Alert`)                                               |
| Metric tables (one per question) | `DataTable` (spine organism, `spine://components/DataTable`) | default, hover, focus, pressed, disabled; loading (its own `Spinner`), empty, error (`error` prop with retry) |
| Insufficient-data marker         | `Badge` / `Chip`                                             | default (text, not colour alone)                                                                              |
| Guest caption (admins only)      | `Alert` tone info                                            | default                                                                                                       |
| Empty report                     | `Empty`                                                      | default                                                                                                       |
| Error                            | `Alert` + `DataTable` `error` prop                           | default, focus-visible (retry)                                                                                |

Rules: no hardcoded colour, spacing, font size or `z-index`; every value reads a `var(--token)`. Tables use real table semantics (`DataTable` caption required). Filter changes do not move focus. Charts are out of v1, so no colour-only encoding arises. Spine has no chart primitive: a chart is a spine change and is not built locally.

---

Back to the index: [Epic Plan 25-49](../../planning/epics-25-49.md)
