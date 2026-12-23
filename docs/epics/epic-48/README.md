---
purpose: "Epic 48 pack: Release Readiness - minimal RBAC, server-evaluated flags, E2E, gated rollout and rollback, VER-01..04. Planned; the epic-ready gate is READY since epics 45 and 47 closed as completed (2026-12-22)."
status: planned
last-verified: 2026-12-23
type: planning
---

# Epic 48: Release Readiness

**Status:** planned

Binding text: [`docs/planning/epics/epic-48.md`](../../planning/epics/epic-48.md) (wins on conflict). Roadmap: [Epic Plan 25-49](../../planning/epics-25-49.md).

Readiness: `npm run epic:ready -- 48` was BLOCKED on 2026-12-22 before the epic 45 and epic 47 closes (both `completed-with-gaps` or `in-progress`). Re-run after the close commits: READY, every dependency `completed` (31 to 47). This pack is the plan that closes the release gate; stories of 48 may start from this point.

## Goal

Ship it safely. Every CR and PS path is exercised end to end, the release surfaces sit behind flags that the server evaluates, and a bad cohort can be rolled back without a deploy. Carries MVP-14, MVP-16, MVP-17 and launch gates VER-01 to VER-04 (binding text).

## Scope

**In:**

- Minimal RBAC (48-1, 48-2): `User.role` as the source of truth, server guards read it, deny-by-default route matrix, `AuditLog` for every admin write.
- Staging data hygiene (48-3): `User.encrypted_pii_profile` and a seed-time assertion of zero raw PII.
- Feature flags (48-4) and ADR-06 tests (48-5): flags evaluated at the API/router; telemetry non-blocking except `review_rating`.
- Pivot learner-state adapter and KPI gate runner (48-6): depends on 47-12 and 47-G2.
- End-to-end suite (48-7), gated rollout and rollback rehearsal (48-8), VER-02 (48-9), VER-03 (48-10), goal-router design-gate capture (48-11), VER-01 owner-run UAT (48-12).

**Out (binding NON-GOALS):** admin console (S-12B, deferred by C9); tutor portal; multi-tenant or SSO; a second environment tier; 60 fps stroke validation (EXP-03). A CDN for audio is a post-v1 cost decision; 48-10 measures the existing signed-URL and cache path.

**Test database rule (owner decision, 2026-12-22):** every integration story (48-2, 48-3, 48-4, 48-6, 48-9) and every 45 and 47 gap story runs against a disposable database that the owner supplies through `TEST_DATABASE_URL` (corrected 2026-12-22 from `DATABASE_URL`; `tests/setup.ts` maps it into `DATABASE_URL` for the run). That is the variable `getDatabaseUrl()` reads in `apps/backend/tests/integration/helpers/db.ts`. No integration story touches the shared dev database.

**Edge cases:**

- **Guest:** no admin route applies to a guest. A release flag applies to a guest only when its key is marked `follow` (`bridge_enabled` and `month4_pivot_enabled`, decision 2026-12-23): the guest gets the row value, ON only for an enabled row with an empty cohort. Every other key is OFF for a guest. The E2E suite (48-7) walks the guest path of the router, review and reader. Guest activity writes no server event row (47 AC3).
- **Empty:** a flag with no row evaluates to its default, off (recommended default, 48-4). An empty pivot cohort returns 0, not an error (47 AC4).
- **Error:** a flag that cannot be evaluated falls back to the prior behaviour, and 48-8 rehearses that rollback. A failed `review_rating` write rolls the review back (ADR-06 exception, 48-5).
- **Loading:** the rollout gate holds the next cohort step while the 47 KPI report is loading (48-6).
- **Offline:** the release gate is a server and operator concern. Learner-side offline behaviour belongs to each feature's own epic.

## Seam contracts

The types, routes and events this epic owns. Items marked planned are not in the tree today (checked 2026-12-22).

- `User.role` (`ADMIN` | `LEARNER`) - planned, 48-1. Not in `apps/backend/prisma/schema.prisma`; the `User` model has `isAdmin` (line 14). Consumer: the route guards.
- `AuditLog` - planned, 48-2. No such model in the schema. Consumer: every admin write (curriculum edit, carryover-weight change, flag toggle).
- `User.encrypted_pii_profile` - planned, 48-3. Not in the schema. Consumer: the staging seed assertion.
- `FeatureFlag` - built, 48-4 (migration `20261223140000_add_feature_flag`). Release keys, closed set (2026-12-23): `month4_pivot_enabled` (binding pre-answer), `bridge_enabled`, `writing_surface_enabled`, `guardrail_nudges_enabled`. `path_switcher_enabled` was removed on 2026-12-23 (see Decisions).
- `GET /v1/admin/telemetry/kpis` - exists (`ROUTE_PATTERNS.adminTelemetryKpis`, `packages/shared-constants/src/index.js:58`; controller `apps/backend/src/modules/telemetry/nest/telemetry-kpi.controller.ts`). It is the only `/v1/admin/*` route in `ROUTE_PATTERNS` today. The curriculum and flag routes named in the binding text do not exist; 48-2 decides whether they are created or the matrix covers only what exists.
- Learner routes the E2E walks: `reviewItems` (`/v1/review/items`, line 33), `bridgeConfirm`, `bridgeCarryover`, `bridgeQueue`, `bridgeItemComplete` (lines 59-62).
- Stop signal: the 47 `KpiReport` (retention and churn sections), read through `GET /v1/admin/telemetry/kpis`.

## Stories

| #     | Story                                                    | Status      | Commit |
| ----- | -------------------------------------------------------- | ----------- | ------ |
| 48-1  | Role model: `User.role` from `isAdmin`; guards read role | planned     | -      |
| 48-2  | Route-matrix test, deny-by-default, `AuditLog`           | in-progress | -      |
| 48-3  | `User.encrypted_pii_profile` and staging PII assertion   | planned     | -      |
| 48-4  | `FeatureFlag` model and router evaluation                | completed   | -      |
| 48-5  | ADR-06 tests (flag placement, non-blocking telemetry)    | completed   | -      |
| 48-6  | Pivot adapter and KPI gate runner (needs 47-12, 47-G2)   | in-progress | -      |
| 48-7  | End-to-end suite (AC1, AC2, 48-4 AC3)                    | completed   | -      |
| 48-8  | Rollout and rollback rehearsal (staging is owner-run)    | planned     | -      |
| 48-9  | VER-02: 16 simulated weeks                               | completed   | -      |
| 48-10 | VER-03: route RBAC, rate limit, audio cache latency      | completed   | -      |
| 48-11 | Goal-router design-gate browser capture                  | planned     | -      |
| 48-12 | VER-01: UAT with tutor sign-off (owner-run)              | planned     | -      |

Story docs: [48-1](story-48-1-role-model.md), [48-2](story-48-2-route-matrix-audit-log.md), [48-3](story-48-3-pii-staging-assertion.md), [48-4](story-48-4-feature-flags.md), [48-5](story-48-5-adr06-tests.md), [48-6](story-48-6-pivot-adapter-kpi-gate.md), [48-7](story-48-7-e2e-suite.md), [48-8](story-48-8-rollout-rollback.md), [48-9](story-48-9-ver02-carryover-audit.md), [48-10](story-48-10-ver03-rbac-rate-latency.md), [48-11](story-48-11-goal-router-capture.md), [48-12](story-48-12-ver01-uat.md).

Gates into this epic, owned by the 45 and 47 packs: 45-G1 to 45-G4 (`docs/epics/epic-45/`), 47-12 and 47-G2 to 47-G6 (`docs/epics/epic-47/`).

## Acceptance criteria

The binding ACs are AC1 to AC9 in `docs/planning/epics/epic-48.md`, unchanged and unticked. Each is mapped to its stories here. An AC not delivered stays unticked and the epic closes `completed-with-gaps`.

- [ ] AC1 - E2E suite traverses every path on a seeded learner and fails if a step is unreachable (48-7).
- [ ] AC2 - Every flagged surface reverts cleanly, with no orphaned rows (48-4, 48-7).
- [ ] AC3 - RBAC: a Learner token cannot reach an admin route; an admin token cannot mutate study state; every admin write appends an `AuditLog` row (48-1, 48-2).
- [ ] AC4 - The rollout gate reads its stop signal from 47 metrics, not a manual judgement (48-6, 48-8).
- [ ] AC5 - UAT findings each carry an owner and a disposition (48-12).
- [ ] AC6 - VER-02: carryover accuracy and lag audit over at least 16 simulated weeks (48-9).
- [ ] AC7 - VER-03: route RBAC check, API rate-limit check and audio cache latency check pass and are recorded (48-10).
- [ ] AC8 - Staging seed asserts zero raw PII and `encrypted_pii_profile` is separate from `User.id` (48-3).
- [ ] AC9 - ADR-06: flags evaluated at the API/router; telemetry non-blocking except `review_rating` (48-5).

## Deferrals

- Admin console (S-12B) -> not v1 (C9). Route-level guards only (48-2).
- Tutor portal, multi-tenant, SSO, second environment tier -> not v1 (binding NON-GOALS).
- 60 fps stroke validation -> EXP-03.
- Audio CDN -> post-v1 cost decision (owner). 48-10 tests the existing path.
- Scheduled production fitting run -> owner ops, outside this plan (see 45-G4).

## Launch preconditions

These are required states before a deploy. They are not deferrals: each one is a step the deploy depends on. Deferrals above holds not-v1 items only.

- **Production release flags ON (48-4, 48-8 step 0).** Before the deploy that carries 48-4, the production `FeatureFlag` rows for `writing_surface_enabled`, `guardrail_nudges_enabled`, `bridge_enabled` and `month4_pivot_enabled` must be ON with an empty cohort (an empty cohort means every signed-in learner). A missing row evaluates OFF, so without these rows the gated surfaces return 404 to learners on production. The seed is not the production path.
  - Set each row through `PUT /v1/admin/flags/:flagKey` (audited, one `AuditLog` row per write), or through a reviewed one-off script.
  - Verify each row with a read before the deploy, and record the four flag keys with their state and the date in story 48-8.

## Verification (at close)

Not run. This is a plan pack; the table is filled by `epic-close` at close.

| Gate   | Command              | Result              |
| ------ | -------------------- | ------------------- |
| Tier 2 | `quality-gates` 6-20 | not run (plan only) |

## Decisions

- **Story 48-7 gating amendment, 2026-12-23 (architect decision, option a; not a narrowing).** `month4_pivot_enabled` now also gates `POST /v1/progression/pivot-preview/acknowledge`, after `RequireAuthGuard` and `DenyAdminStudyWriteGuard`. A flag-OFF probe had returned 204 and written `PhaseGate.pivotPreviewAcknowledgedAt`, which breaks 48-4 AC3 as written. With the flag OFF the route answers 404 and writes no row. Acknowledged rows written earlier are not orphans and are not backfilled.
- **Story 48-7 limitation carried to launch, 2026-12-23.** The production tone scorer is `NotConfiguredToneScorer` (Story 31-1, M2), so a real tone-gate pass cannot run until a scorer is wired. The 48-7 chain test stubs `TONE_SCORER`; it does not close this gap.
- **Architect decisions applied, 2026-12-23 (owner final on the three points below).** Recorded on branch `epic-48-release-readiness`.
  - **Bridge and pivot gated, guest policy `follow`.** `bridge_enabled` and `month4_pivot_enabled` are gated (48-4). Both routes are guest-reachable, so both keys carry guest policy `follow` in `RELEASE_FLAG_GUEST_POLICY`: a guest gets the row value (ON only for an enabled row with an empty cohort). The other keys keep guest OFF. The 48-4 cohort text is amended to "guests OFF, except keys marked follow".
  - **`path_switcher_enabled` removed, 2026-12-23.** No backend or frontend route or caller existed (grep). The key is removed from the registry, the evaluator tests and the admin-service tests. `bridge_enabled` replaces it. The binding pre-answer text is left as history.
  - **Production ON rows are a launch precondition, not a deferral.** See "Launch preconditions" above and 48-8 step 0.
  - **Study-write rule (48-2).** Every non-admin route with POST, PUT, PATCH or DELETE, enumerated from Nest metadata, is a study write unless named in the explicit exclusion list with a reason. The exclusion list is pinned by set equality, so a new exclusion is a reviewed change. The five unverified routes stay included by scope, with "persistence unverified" recorded in 48-2 Gaps.
  - **Gemini stubbed in the route matrices (48-2).** The `GeminiClient` provider is overridden in `tests/admin-route-matrix.test.ts` and the integration matrix, and the boot health probe is disabled. The suites assert zero calls reached the stub. No production code changed.
  - **Story 48-6 volume gate and the 45 and 47 closure.** Owner direction (2026-12-23): 45 and 47 closure is part of epic 48 in this PR, and any limitation is narrowed on record, never by weakening an assertion.

- **Owner acknowledgement, 2026-12-22 (gap-closure plan).** Recorded before any binding-text change in the plan commit. Source: owner answers relayed to the planning run on 2026-12-22.
  - **3A restated.** "45 and 47 are `completed` before 48 starts" (matches `scripts/epic-ready.mjs:29,64`; the script is not edited). This supersedes the earlier "completed-with-gaps counts as complete" wording. The binding Dependencies line and the 3A Decisions text in `epic-48.md` are corrected to the restated wording.
  - **Epic 47 reopened** to `in-progress`, with story 47-12 for the pivot learner-state read adapter. The 2026-12-22 move of item A to epic 48 is superseded for ownership; 48 depends on 47-12.
  - **Test database.** The owner provides a disposable `DATABASE_URL`. Integration stories never touch the shared dev database. The variable is `DATABASE_URL` (code truth, `getDatabaseUrl()`); the `TEST_DATABASE_URL` wording in the 45 README is corrected.
  - **Correction 2026-12-22 (test database variable), supersedes the `DATABASE_URL` wording in the bullet above.** The owner's disposable database is the Neon `test` branch (cloned from dev), supplied as `TEST_DATABASE_URL` in the root `.env.local`. `apps/backend/tests/setup.ts` copies it into `DATABASE_URL` for integration runs and refuses to run when the two are equal. `getDatabaseUrl()` reads `TEST_DATABASE_URL`. The 45 README wording was not changed to `DATABASE_URL`; that statement in this bullet was wrong. The rule that integration stories never touch the shared dev database is unchanged.
  - **Recommendation recorded 2026-12-22, binding text NOT edited.** `docs/planning/epics/epic-48.md` gap 4 (around line 134) says the rollback test reads `DATABASE_URL` through `getDatabaseUrl()`. The code reads `TEST_DATABASE_URL`. Recommendation: change that binding wording to `TEST_DATABASE_URL` (mapped to `DATABASE_URL` by `tests/setup.ts`). Left unchanged until the owner acknowledges it in chat.
  - **Push allowed** for CI observation (45-G1, 45-G2).
  - **Epic 41 stays `completed`.** AC9 and AC10 evidence is present in code: `apps/backend/src/modules/bridge/services/__tests__/verification-41-9.test.ts` (describe "AC9: persistence row counts and replay"). The not-closed lines in the 47 pack are corrected; 47-G3 re-runs the evidence against real rows.
  - **Volume gate, recommended default taken:** p95 at or under 1 s at 10^6 rows (47-G2). The index stays with epic 32.
  - **Epic 41 is not reopened.** The roadmap 41 row now reads completed.
- **Story 48-6 AC2 narrowed, 2026-12-23 (owner instruction, epic 48 build run).** The stop signal is the 47 `KpiReport` retention and churn sections (`week2Retention` and `pivotChurnCohort`), not failed CR or PS rows. The runner holds the step while the report is loading and on a failed retention or churn signal. Failed CR and PS rows are excluded: `buildKpiReport` emits `complianceRows`, but the 47 report builds them from empty fixture inputs, so they carry no real signal yet. Full text and status: [`story-48-6-pivot-adapter-kpi-gate.md`](story-48-6-pivot-adapter-kpi-gate.md). The per-step hold logic is not implemented in 48-6, so this criterion stays unticked.
- **Story 48-6 status, 2026-12-23.** 47-12 and 47-G2 are both completed in their records. The volume gate runner is `npm run verify:kpi-volume` in `apps/backend` (test branch only, p95 at or under 40 s).
- **Recorded recommendation, binding text NOT edited (decision reversal).** The owner direction is that 48 builds `FeatureFlag` as the release store and epic 34 stays unchanged. The binding text says the server-side flag store is Epic 34's and that 48 never builds a second store (`docs/planning/epics/epic-48.md`, flags bullet and clause 4). Recorded here as the recommendation: 48 owns the release keys, the cohort or override and the API/router evaluation (48-4), with the store question returned to the owner. The binding line is left unchanged until the owner acknowledges the reversal in chat.
- **Other recommended defaults taken (owner to confirm):** VER-01 is an owner-run UAT with tutor sign-off as the precondition for the 10% step; item E of epic 47 (repo-wide `states[]` and 401 wording) is flagged only, not changed in 48; no branch-history rewrite; the scheduled production fitting run is owner ops and outside this plan.
- **Premise corrections applied to the binding text in the plan commit** (acknowledged above): the runbook anchor moves from `deployment.md` `:425` to `:482` (heading `## Rollback`); the retirement note moves from `:446` to `:503`; the goal-router design doc exists at `apps/frontend/src/features/goal-router/docs/design.md`, so the "absent" premise becomes "design-gate browser capture only"; the goal-router route is `apps/frontend/src/router/LearnRoutes.tsx:64` (the binding said `:54`).
- **Owner-only decisions, recommended default recorded, owner to confirm:** the tutor and beta learners for VER-01 (owner names them; if none by the business requirement, the 10% precondition holds); the numeric stop floor (hard stop on any failed CR or PS row; hold at 50% if week-1 retention is below baseline); cohort percentage plus a named QA allow-list; one seed-provisioned admin, no self-registration; keep the PII split (48-3 fails on any raw PII).

- **Story 48-9 (VER-02) built, 2026-12-23 (architect decisions, binding).** 20 seeded learners over 16 simulated weeks (1,600 transitions, fixed seed 48009). The carryover calculator is checked against an independent oracle: 320 learner-week checkpoints, 0 mismatches. The audit runs at the code default carryover weight 1.0; the stored weight and the weighted path are not audited (narrowed). The database is used only for one pivot read (`PivotLearnerStateReader`, 20 of 20 fixture learners, 45 mastered spoken words read vs 45 by the oracle). Results and the mutation check: [`story-48-9-ver02-carryover-audit.md`](story-48-9-ver02-carryover-audit.md). The VER-02 binding text says "lag-threshold" without a definition; the record reads it as the CR-05 pivot threshold (`PIVOT_MASTERED_SPOKEN_MIN` 300), which no simulated learner reaches (maximum 4 mastered words), so that path is checked at the boundary only. **Proposed for the architect to ratify.**
- **Ratified 2026-12-23 (architect):** 48-9 lag-threshold reading (Epic 40 pivot trigger, boundary-checked); 48-10 latency recorded, not gated. AC6 and AC7 stay unticked until epic-close.
- **Story 48-10 (VER-03) built, 2026-12-23 (architect decisions, binding).** RBAC is the 48-2 route matrix (route-level, 18 of 18 passing, no screen). The rate limit is proved in process on the real Nest shell: 30 of 30 under budget accepted, request 31 refused with 429 on `POST /api/v1/client-errors`. The audio path is timed in process with GCS, TTS and cache stubbed: 1,000 cache-hit calls, p95 recorded as 0.0067 ms. **Narrowed (recorded, not weakened):** no GCS network latency, no CDN (out of v1), no distributed rate-limit counter, no load run. `apps/backend/scripts/loadTest.yml` stays inert; `artillery` is not added and is a post-v1 enhancement. The architect set no audio millisecond ceiling, so the p95 is recorded, not gated; **proposed for the architect to ratify or to set a ceiling.** Results: [`story-48-10-ver03-rbac-rate-latency.md`](story-48-10-ver03-rbac-rate-latency.md).
- **Epic 48 integration totals, 2026-12-23 (after 48-9 and 48-10).** `RUN_DB_WRITE_TESTS=1 npm run test:integration` in apps/backend: `Test Files 62 passed (62)`, `Tests 536 passed (536)`, 0 skipped. The epic-level ACs AC6 and AC7 stay unticked until `epic-close` reads the records above.

## Design note (UI epics only)

UI: none new (binding UI scope). Story 48-11 captures the existing `/learn/goal-router` surface against its design doc at `apps/frontend/src/features/goal-router/docs/design.md`. This pack specifies no component set; the state list belongs to that design doc.

---

Back to the index: [Epic Plan 25-49](../../planning/epics-25-49.md)
