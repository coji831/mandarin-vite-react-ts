---
purpose: "Epic 48 pack: Release Readiness - minimal RBAC, server-evaluated flags, E2E, gated rollout and rollback, VER-01..04. Closed 2026-12-23 as completed: AC5 (VER-01 UAT sign-off) is demoted out of the acceptance criteria to OPERATING, owner-run outside the epic, by owner direction."
status: completed
last-verified: 2026-12-23
type: planning
---

# Epic 48: Release Readiness

**Status:** completed (closed 2026-12-23, on the owner's final direction and the architect's decisions of 2026-12-23). AC5 (VER-01 UAT sign-off) is demoted out of the acceptance criteria to OPERATING by owner direction, 2026-12-23: owner-run outside the epic, not a not-v1 deferral and not a technical gap. Epics 45 and 47 closed in this pack (owner direction: their closure is part of epic 48). The other owner-run steps are OPERATING, listed under Launch preconditions. Every remaining binding AC (AC1 to AC4 and AC6 to AC9) is ticked, so the epic-close check finds no unticked AC on a `completed` epic.

Binding text: [`docs/planning/epics/epic-48.md`](../../planning/epics/epic-48.md) (wins on conflict; its `epic-status` is set to `completed` at this close, and one note line records the AC5 demotion; no binding AC text is changed or deleted). Roadmap: [Epic Plan 25-49](../../planning/epics-25-49.md).

Readiness: `npm run epic:ready -- 48` was BLOCKED on 2026-12-22 before the epic 45 and epic 47 closes. Re-run at this close: see Verification (at close).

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

The types, routes and events this epic owns (measured at the close, 2026-12-23, against `apps/backend/prisma/schema.prisma`).

- `User.role` (`ADMIN` | `LEARNER`) - built, 48-1 (`schema.prisma:23`, default `LEARNER`). `User.isAdmin` remains as the derived interim flag until the guards read `role` in a later change (48-1 AC4 moved out). Consumer: the route guards.
- `AuditLog` - built, 48-2 (`schema.prisma:1233`). Consumer: every admin write (curriculum edit, carryover-weight change, flag toggle).
- `User.encrypted_pii_profile` - built, 48-3 (`schema.prisma:25`, mapped from `encryptedPiiProfile`, nullable). Consumer: the staging seed assertion.
- `FeatureFlag` - built, 48-4 (`schema.prisma:1216`; migration `20261223140000_add_feature_flag`). Release keys, closed set (2026-12-23): `month4_pivot_enabled` (binding pre-answer), `bridge_enabled`, `writing_surface_enabled`, `guardrail_nudges_enabled`. `path_switcher_enabled` was removed on 2026-12-23 (see Decisions).
- `GET /v1/admin/telemetry/kpis` - exists (`ROUTE_PATTERNS.adminTelemetryKpis`, `packages/shared-constants/src/index.js:58`; controller `apps/backend/src/modules/telemetry/nest/telemetry-kpi.controller.ts`). The admin routes now in `ROUTE_PATTERNS` (checked at the close): `PUT /v1/admin/flags/:flagKey` (`adminFlagToggle`), `PUT /v1/admin/curriculum/words/:wordId/hsk-level` and `PUT /v1/admin/curriculum/characters/:characterId/hsk-level`, and `GET` and `PUT /v1/admin/carryover/weight` (`adminCarryoverWeight`). 48-2 created the flag and curriculum write routes with their `AuditLog` writes (see 48-2).
- Learner routes the E2E walks: `reviewItems` (`/v1/review/items`, line 33), `bridgeConfirm`, `bridgeCarryover`, `bridgeQueue`, `bridgeItemComplete` (lines 59-62).
- Stop signal: the 47 `KpiReport` (retention and churn sections), read through `GET /v1/admin/telemetry/kpis`.

## Stories

| #     | Story                                                    | Status    | Commit |
| ----- | -------------------------------------------------------- | --------- | ------ |
| 48-1  | Role model: `User.role` from `isAdmin`; guards read role | completed | -      |
| 48-2  | Route-matrix test, deny-by-default, `AuditLog`           | completed | -      |
| 48-3  | `User.encrypted_pii_profile` and staging PII assertion   | completed | -      |
| 48-4  | `FeatureFlag` model and router evaluation                | completed | -      |
| 48-5  | ADR-06 tests (flag placement, non-blocking telemetry)    | completed | -      |
| 48-6  | Pivot adapter and KPI gate runner (needs 47-12, 47-G2)   | completed | -      |
| 48-7  | End-to-end suite (AC1, AC2, 48-4 AC3)                    | completed | -      |
| 48-8  | Rollout and rollback rehearsal (staging is owner-run)    | deferred  | -      |
| 48-9  | VER-02: 16 simulated weeks                               | completed | -      |
| 48-10 | VER-03: route RBAC, rate limit, audio cache latency      | completed | -      |
| 48-11 | Goal-router design-gate browser capture                  | completed | -      |
| 48-12 | VER-01: UAT with tutor sign-off (owner-run)              | deferred  | -      |

Status at close (2026-12-23): 10 stories completed; 48-8 and 48-12 deferred, their owner-run steps recorded as OPERATING (a story is completed only when every AC is ticked or moved out with a record: 48-8 and 48-12 have owner-run ACs moved out, so their status is `deferred`, not `completed`).

Story docs: [48-1](story-48-1-role-model.md), [48-2](story-48-2-route-matrix-audit-log.md), [48-3](story-48-3-pii-staging-assertion.md), [48-4](story-48-4-feature-flags.md), [48-5](story-48-5-adr06-tests.md), [48-6](story-48-6-pivot-adapter-kpi-gate.md), [48-7](story-48-7-e2e-suite.md), [48-8](story-48-8-rollout-rollback.md), [48-9](story-48-9-ver02-carryover-audit.md), [48-10](story-48-10-ver03-rbac-rate-latency.md), [48-11](story-48-11-goal-router-capture.md), [48-12](story-48-12-ver01-uat.md).

Gates into this epic, owned by the 45 and 47 packs: 45-G1 to 45-G4 (`docs/epics/epic-45/`), 47-12 and 47-G2 to 47-G6 (`docs/epics/epic-47/`).

## Acceptance criteria

The binding ACs are AC1 to AC9 in `docs/planning/epics/epic-48.md`; the lines below paraphrase them, and the binding text governs (see the note after AC9). Each is mapped to its stories here. An AC not delivered and not moved out with a record stays unticked and the epic would close `completed-with-gaps`. At this close AC5 is demoted out of this list to OPERATING by owner direction (2026-12-23; see Launch preconditions), so the list holds AC1 to AC4 and AC6 to AC9, all ticked, and no AC is a gap. The numbering of the remaining ACs is unchanged.

- [x] AC1 - E2E suite traverses every path on a seeded learner and fails if a step is unreachable (48-7). Record: the tone gate is walked with `TONE_SCORER` stubbed; a real tone-gate pass is not claimed (see Launch preconditions).
- [x] AC2 - Every flagged surface reverts cleanly, with no orphaned rows (48-4, 48-7; in-repo flag-revert drill 48-8, 4 of 4 on the test branch). The staging drill is OPERATING (48-8).
- [x] AC3 - RBAC (F-05): a Learner token cannot reach an admin route; an admin token cannot mutate study state (403 both ways, 48-2); admin routes are deny-by-default; every admin write appends an AuditLog row with who / when / what (48-2). Narrowed 2026-12-23: an admin cannot read the encrypted PII profile (`encrypted_pii_profile`, 48-3 AC4); v1 has no decrypt path, so decrypted content is not claimed.
- [x] AC4 - The rollout gate reads its stop signal from 47 metrics, not a manual judgement (48-6, 48-8). Built and unit-tested: `decideRolloutStep` (27 of 27) reads `week2Retention` and `pivotChurnCohort`. Record: wiring the decision into a live rollout step and the numeric floor and ceiling are OPERATING (owner).
- [x] AC6 - VER-02: carryover accuracy and lag audit over at least 16 simulated weeks (48-9). Narrowed on record in 48-9: the lag-threshold reading is the Epic 40 pivot trigger, boundary-checked.
- [x] AC7 - VER-03 (F-06): route-level RBAC isolation (48-2), API rate-limit (429 on request 31 of 30, 48-10) and the audio cache-path latency check pass and are recorded (48-10). Narrowed 2026-12-23: no CDN in v1 (post-v1 cost decision); the audio check is the in-process signed-URL and cache path with GCS, TTS and cache stubbed, passing on its cache-hit assertions, p95 recorded and not gated; no network or load run is claimed.
- [x] AC8 - Staging seed assertion (F-07): the seed-time assertion fails on raw PII in the seeded User rows (email, displayName); `User.encrypted_pii_profile` is a separate nullable column from `User.id` (48-3). Narrowed 2026-12-23: no second environment tier exists (binding OUT), so the evidence is the test-branch seed run and the unit tests; a live staging seed run is OPERATING (owner-run).
- [x] AC9 - ADR-06: flags are evaluated at the API/router (a client-side flag change does not unlock a surface); telemetry writes are non-blocking, except `review_rating`, where a failing write rolls the review back (ReviewService.test.ts:615; real-DB review-rating-rollback); a slow or failing telemetry sink does not fail or slow the request (48-5).

Paraphrase note: the binding text is in `docs/planning/epics/epic-48.md` and governs; it is not edited here beyond the AC5 note. Each AC line above is a narrowed record of that text (architect ruling, 2026-12-23), not a rewrite. The narrowing for AC3, AC7, AC8 and AC9 is written on each line. AC5 is not a checkbox in this list: it is OPERATING (owner-run outside the epic, owner direction 2026-12-23) and is recorded under Launch preconditions.

## Deferrals

- Admin console (S-12B) -> not v1 (C9). Route-level guards only (48-2).
- Tutor portal, multi-tenant, SSO, second environment tier -> not v1 (binding NON-GOALS).
- 60 fps stroke validation -> EXP-03.
- Audio CDN -> post-v1 cost decision (owner). 48-10 tests the existing path.

## Launch preconditions

These are OPERATING items: the owner executes them outside the epic, and they do not block the close (owner direction, 2026-12-23: non-technical items are OPERATING or NON-REQUIRED and do not block). Each one is a state a deploy or launch depends on. They are not deferrals: Deferrals above holds not-v1 items only.

- **Launch precondition (OPERATING): four production FeatureFlag rows ON with an empty cohort before deploy (48-4, 48-8 step 0).** Before the deploy that carries 48-4, the production `FeatureFlag` rows for `writing_surface_enabled`, `guardrail_nudges_enabled`, `bridge_enabled` and `month4_pivot_enabled` must be ON with an empty cohort (an empty cohort means every signed-in learner). A missing row evaluates OFF, so without these rows the gated surfaces return 404 to learners on production. The seed is not the production path.
  - Set each row through `PUT /v1/admin/flags/:flagKey` (audited, one `AuditLog` row per write), or through a reviewed one-off script.
  - Verify each row with a read before the deploy, and record the four flag keys with their state and the date in story 48-8.

- **Launch precondition (OPERATING): wire a production ToneScorer under epic 31-1 before any learner passes the gate.** 48-7 walks the tone gate with `TONE_SCORER` stubbed; production binds `NotConfiguredToneScorer` (`apps/backend/src/modules/speech-scoring/nest/speech-scoring.module.ts`). A real tone-gate pass is not claimed by this epic.
- **Owner-run (OPERATING): staging rehearsal and 10/50/100 rollout run outside the epic.** The in-repo flag-revert drill closes the in-repo part of AC2 (48-8). Each rollout step is gated by the 48-6 decision.
- **VER-01 human tutor and beta-learner sign-off (OPERATING):** VER-01 human tutor and beta-learner sign-off. OPERATING, owner-run outside the epic (2026-12-23), demoted from the acceptance criteria by owner direction. This is the former AC5 (UAT findings with an owner and a disposition), moved here with its binding text unchanged. Agent rehearsals in `docs/epics/epic-48/evidence/48-12` are not sign-off. The tutor sign-off is the 10% launch precondition (recommended default, owner-named tutor and learners).
- **Owner-set values (OPERATING, 48-6):** the retention floor and churn ceiling for `decideRolloutStep` (`apps/backend/scripts/verify/rollout-hold-decision.ts`) are not set in the epic and are not hardcoded. The owner sets them and wires the decision into each rollout step. 48-6 AC2 is moved out with this record.
- **Live staging seed run (OPERATING, 48-3).** The zero-raw-PII assertion runs on the test branch at this close. A live staging seed run is owner-run. Classified OPERATING at close (2026-12-23) by the rule that non-technical, operator-run items are OPERATING; the owner confirms the classification.
- **Owner-run (OPERATING): scheduled production fitting run.** Owner ops, outside this plan (see 45-G4). Moved here from Deferrals: it is operational, not a not-v1 item.
- **47 AC1 owner acknowledgement (OPERATING).** "Owner acknowledgement, 2026-12-23: 47 AC1 reads week-2 registered retention as recorded in the 47 README." See [`docs/epics/epic-47/README.md`](../epic-47/README.md) `## Owner decisions (recorded)`.

## Verification (at close)

Close HEAD `fdb51e48` (branch `epic-48-release-readiness`, local, not pushed). The Tier 2 run is in [`evidence/tier2-run.md`](evidence/tier2-run.md) (written at `fdb51e48`, 2026-12-23). Gate results are the verbatim summary lines recorded there, plus the audit and truth-check records below.

### Tier 2 gates at HEAD fdb51e48

| Result (from `tier2-run.md`)                  | Count |
| --------------------------------------------- | ----- |
| PASS                                          | 27    |
| FAIL                                          | 0     |
| KNOWN-RED                                     | 0     |
| NOT RUN in that run (gates 11, 12, 13 manual) | 3     |
| NOT APPLICABLE (gate 9, design audit, parked) | 1     |

The three manual gates were completed at this close and are recorded below: gate 11 (frontend audit), gate 12 (backend audit), gate 13 (truth-check). Gate 9 is NOT APPLICABLE (parked 2026-12-13; reads `SPINE_ROOT`).

### Database-write suites (attestation)

Four suites run green by attestation, 2026-12-23, HEAD `fdb51e48`. Command, per file, from `apps/backend`: `RUN_DB_WRITE_TESTS=1 npx vitest run --config vitest.integration.config.ts tests/integration/<file>.test.ts` (the integration target is `TEST_DATABASE_URL`, the Neon `test` branch).

| Suite file                          | Result (final run) | Skipped |
| ----------------------------------- | ------------------ | ------- |
| `release-flag-revert-drill.test.ts` | 4 of 4 passed      | 0       |
| `user-role-backfill.test.ts`        | 3 of 3 passed      | 0       |
| `ver02-carryover-audit.test.ts`     | 5 of 5 passed      | 0       |
| `goal-router-preview.test.ts`       | 1 of 1 passed      | 0       |

Full integration run in the same record: `RUN_DB_WRITE_TESTS=1 npm run test:integration` in `apps/backend`, `Test Files 63 passed (63)`, `Tests 540 passed (540)`, 0 skipped. CI skips these suites by design: the suites are opt-in (`writesAllowed` is `RUN_DB_WRITE_TESTS === "1"`), no workflow under `.github/workflows` sets that variable, and CI has no test database.

### Audits (gates 11 and 12), 2026-12-23

| Gate | Check                                                                                            | Result                                                                    |
| ---- | ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------- |
| 11   | Frontend audit, `.claude/skills/frontend-audit/SKILL.md`, scope `apps/frontend` since `6300bb79` | PASS, 0 blocking, 0 findings in the delta, 2026-12-23                     |
| 12   | Backend audit, `.claude/skills/backend-audit/SKILL.md`, scope `apps/backend` since `6300bb79`    | PASS, 0 blocking, 1 new low finding (non-blocking, open item), 2026-12-23 |

- **Gate 11, frontend audit (`.claude/skills/frontend-audit/SKILL.md`).** Scope: `apps/frontend` changed since the audit baseline `6300bb79` (3 files, 38 insertions, 1 deletion): `apps/frontend/src/features/readers/hooks/__tests__/usePivotStatus.test.tsx`, `apps/frontend/src/features/readers/services/__tests__/pivotStatusService.test.ts` (the flag-off 200 empty-body case), and `apps/frontend/src/mocks/handlers/chengyu-handlers.ts` (the tone-sandhi pinyin `yí` for 背水一战). Result: PASS, 0 blocking, 0 findings in the delta. Part 1 (UI rubric) does not apply: no component or page changed in the delta. Part 2: no state in a component, no `apiClient` call from a component or hook (the test mocks it), no literal colour or spacing values in the delta. Scope note: `git diff main...HEAD -- apps/frontend` is wider, because the branch carries epics 31 to 47 that are not on `main`; that wider surface is covered by each epic's own record. Owner to confirm the baseline (open item).
- **Gate 12, backend audit (`.claude/skills/backend-audit/SKILL.md`).** Scope: `apps/backend` changed since `6300bb79` (17 files under `src`, `prisma`, `scripts` and `openapi.yaml`). Production files read in full: `pivot/services/pivotStatus.ts`, `pivot/nest/pivot.module.ts`, `progression/nest/progression-nest.controller.ts`, `progression/nest/progression.module.ts`, `prisma/fixture-user-gate.ts`, `scripts/database/seed-dev.mjs`, `scripts/verify/rollout-hold-decision.ts`, and the `openapi.yaml` change. Test files were not line-audited. Result: 0 blocking. One new low finding, non-blocking: `apps/backend/scripts/database/seed-dev.mjs` calls `spawnSync("prisma db seed", { shell: true })`. The input is developer-run and carries no user data (the same class as the epic 47 follow-up L5). No registry row yet (open item). The epic 47 backend audit (0 blocking) is the record for the earlier branch state; its medium and low items are carried as follows: M1 to `ENH-47-KPI-MEMORY`, and L1 to L6 to `ENH-AUDIT-FOLLOWUPS`, both in [`docs/planning/enhancements.md`](../../planning/enhancements.md).

### Truth-check (gate 13), 2026-12-23

- **Endpoints** (method and path against `ROUTE_PATTERNS` in `packages/shared-constants/src/index.js` and the Nest decorators): `GET /v1/admin/telemetry/kpis` (`adminTelemetryKpis`, `@Get("kpis")`); `PUT /v1/admin/flags/:flagKey` (`adminFlagToggle`, `@Put(":flagKey")`); `PUT /v1/admin/curriculum/words/:wordId/hsk-level` and `PUT /v1/admin/curriculum/characters/:characterId/hsk-level` (`@Put("words/:wordId/hsk-level")`, `@Put("characters/:characterId/hsk-level")`); `GET` and `PUT /v1/admin/carryover/weight` (`@Get("weight")`, `@Put("weight")`); `GET /v1/progression/pivot-status` (`progressionPivotStatus`, `@Get("pivot-status")`); `POST /v1/bridge/confirm` (`bridgeConfirm`, `@Post("confirm")`). The controller `@Controller` prefixes were not separately read; the full paths come from `ROUTE_PATTERNS`.
- **npm scripts:** `verify:kpi-volume`, `db:test:run`, `db:test:migrate` exist in `apps/backend/package.json`; `validate:chengyu-content` exists in the root `package.json`.
- **Data source and models:** `User.role` (`schema.prisma:23`), `User.encryptedPiiProfile` mapped to `encrypted_pii_profile` (`:25`), `FeatureFlag` (`:1216`), `AuditLog` (`:1233`).
- **File anchors:** `apps/backend/src/modules/review/services/__tests__/ReviewService.test.ts:615` (the failing `recordWithin` mock); `apps/frontend/src/router/LearnRoutes.tsx:64` (the goal-router route); `docs/guides/operations/deployment.md:482` (`## Rollback`); `apps/frontend/src/features/goal-router/docs/design.md` (exists).
- **Module folders:** `apps/backend/src/modules/release-flags`, `carryover-weight`, `curriculum-hsk-admin`, `telemetry`, `pivot`, `progression`, `bridge` exist (33 module folders in total, measured).
- **Links:** resolved by `npm run check:doc-links` (result in the next block).

### Surface table (re-opened at close)

| Surface                                               | Outcome                                                                                                                                                                                            |
| ----------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `docs/architecture.md`                                | Verified current. Zustand claim (lines 101, 185, 490) matches `apps/frontend/src/shared/store/` (`userStore`, `uiStore`, `hubStore`, `audioStore`). No edit.                                       |
| `README.md` (root)                                    | Verified current. Zustand claim matches the same store files. No edit.                                                                                                                             |
| `apps/frontend/README.md`                             | Verified current. No endpoint, count or flag claim. No edit.                                                                                                                                       |
| `apps/backend/README.md`                              | Verified current. The `pivot-status` and `pivot-preview/acknowledge` rows match the controller guards. The row does not describe the flag-off behaviour; that is accurate by omission. No edit.    |
| `docs/knowledge-base/`                                | No epic 48 practice extracted at this close. Open item, not a gap in an AC.                                                                                                                        |
| `docs/guides/`                                        | `deployment.md` `## Rollback` at line 482 verified. No edit.                                                                                                                                       |
| `docs/coverage.md` and the generated `docs/README.md` | Regenerated with `npm run generate:system-map`; checked with `npm run check:system-map` (results below).                                                                                           |
| Epic and story docs (45, 47, 48)                      | Close records written; story statuses and AC ticks updated; 48-8 and 48-12 deferred with their records; 48-8 launch note L-2 corrected (the pivot-status read answers 200 with flag OFF, not 404). |
| `.claude/rules/`                                      | No rule changed in this close.                                                                                                                                                                     |

### Close commands (2026-12-23, HEAD fdb51e48)

Verbatim summary lines from the close run (exit 0 unless stated):

```text
npm run generate:system-map     -> Emit complete — run `npm run check:system-map` to verify
npm run check:system-map        -> System map CHECK PASS — docs/README.md + docs/coverage.md match sources
npm run check:doc-links         -> doc links: 127 current · 127 baseline · 0 new · 0 stale · 942 scanned · 47 file(s) with breaks · ok
                                   every one of the 127 unresolved link(s) is pinned in .github/doc-links-baseline.json
npm run format:check            -> All matched files use Prettier code style!   (after Prettier on the three epic 48 / roadmap files edited at close)
npm run epic:ready -- 48        -> epic-status: completed; every dependency 31 to 47 completed; "epic-status is completed — nothing to start." (re-run 2026-12-23 after the AC5 demotion)
npm run epic:close -- --check   -> 10 finding(s), all outside epic 48's own close:
                                   - epic-status set to completed in <sha> without an owner ack: epic-37 (67041310), epic-38 (cdfa4627), epic-39 (bc25597d), epic-40 (0897b15b), epic-41 (d70226c4), epic-42 (20111f2d), epic-43 (4764bbb1), epic-45 (fda311b5), epic-47 (fda311b5)
                                   - docs/epics/epic-40/README.md gate 11 audit is not recorded as PASS in the close record
                                   Epic 48 findings at this check: none. The flip commit for epic 48 is not in git history yet; its Owner-ack line is required when it is committed.
```

The nine owner-ack findings are on historical commits that set `epic-status` before this close. They cannot be satisfied by a new commit; they are recorded as open items for the owner (a history change is out of this run). Epic 40's gate 11 row is also pre-existing.

Launch note L-1 (48-8: a learner who confirms the pivot preview after the flag is reverted sees the acknowledge error alert) is the one open launch note for the owner. Launch note L-2 is closed by code (corrected in 48-8).

## Decisions

- **Owner direction, 2026-12-23 ("demote operating from ac").** Owner-ack: 2026-12-23 "demote operating from ac" (owner direction). Operating items are demoted OUT of the acceptance-criteria list: they are not ACs and carry no checkbox. They live in Launch preconditions (OPERATING), and the owner executes them outside the epic. AC5 (VER-01 UAT sign-off) is the one item demoted under this direction. The AC numbering of the others is unchanged, and the AC5 text is kept in the binding file with a dated note. Because no unticked AC remains, the status is `completed` (the earlier `completed-with-gaps` position below is superseded for this close). The `scripts/epic-close.mjs` check is not changed. No other epic is changed by this entry; epics 45 and 47 carry no operating checkbox.
- **Owner-ack and AC5 disposition, 2026-12-23 (architect decision, recorded at the close commit).** Owner-ack: 2026-12-23 "any nontechnical will be marked as operating and non required, and i will execute them outside of the epic". Under this acknowledgement AC5 (VER-01 UAT) is OPERATING, owner-run outside the epic, and is not a not-v1 deferral; there is no technical gap. Epic 48 stays `completed-with-gaps`, because `scripts/epic-close.mjs` (lines 341-345) treats an unticked epic AC as a gap and exempts only a `completed-with-gaps` status. A rule change to accept an OPERATING-tagged AC with a dated owner-ack, so that the status could be `completed`, is proposed for owner approval and is NOT made. The binding text `docs/planning/epics/epic-48.md` is not edited and its `epic-status` is not changed. This supersedes the "Template note" bullet of the 2026-12-23 close entry; the template change is made in this commit.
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
- **Story 48-6 AC2 narrowed, 2026-12-23 (owner instruction, epic 48 build run).** The stop signal is the 47 `KpiReport` retention and churn sections (`week2Retention` and `pivotChurnCohort`), not failed CR or PS rows. The runner holds the step while the report is loading and on a failed retention or churn signal. Failed CR and PS rows are excluded: `buildKpiReport` emits `complianceRows`, but the 47 report builds them from empty fixture inputs, so they carry no real signal yet. Full text and status: [`story-48-6-pivot-adapter-kpi-gate.md`](story-48-6-pivot-adapter-kpi-gate.md). The per-step hold logic is not implemented in 48-6, so this criterion stays unticked. (Superseded at the 2026-12-23 close: the pure decision function is built in commit `0a71b652`; its wiring is OPERATING. See the epic 48 close entry below.)
- **Story 48-6 status, 2026-12-23.** 47-12 and 47-G2 are both completed in their records. The volume gate runner is `npm run verify:kpi-volume` in `apps/backend` (test branch only, p95 at or under 40 s).
- **Recorded recommendation, binding text NOT edited (decision reversal).** The owner direction is that 48 builds `FeatureFlag` as the release store and epic 34 stays unchanged. The binding text says the server-side flag store is Epic 34's and that 48 never builds a second store (`docs/planning/epics/epic-48.md`, flags bullet and clause 4). Recorded here as the recommendation: 48 owns the release keys, the cohort or override and the API/router evaluation (48-4), with the store question returned to the owner. The binding line is left unchanged until the owner acknowledges the reversal in chat.
- **Other recommended defaults taken (owner to confirm):** VER-01 is an owner-run UAT with tutor sign-off as the precondition for the 10% step; item E of epic 47 (repo-wide `states[]` and 401 wording) is flagged only, not changed in 48; no branch-history rewrite; the scheduled production fitting run is owner ops and outside this plan.
- **Premise corrections applied to the binding text in the plan commit** (acknowledged above): the runbook anchor moves from `deployment.md` `:425` to `:482` (heading `## Rollback`); the retirement note moves from `:446` to `:503`; the goal-router design doc exists at `apps/frontend/src/features/goal-router/docs/design.md`, so the "absent" premise becomes "design-gate browser capture only"; the goal-router route is `apps/frontend/src/router/LearnRoutes.tsx:64` (the binding said `:54`).
- **Owner-only decisions, recommended default recorded, owner to confirm:** the tutor and beta learners for VER-01 (owner names them; if none by the business requirement, the 10% precondition holds); the numeric stop floor (hard stop on any failed CR or PS row; hold at 50% if week-1 retention is below baseline); cohort percentage plus a named QA allow-list; one seed-provisioned admin, no self-registration; keep the PII split (48-3 fails on any raw PII).

- **Story 48-9 (VER-02) built, 2026-12-23 (architect decisions, binding).** 20 seeded learners over 16 simulated weeks (1,600 transitions, fixed seed 48009). The carryover calculator is checked against an independent oracle: 320 learner-week checkpoints, 0 mismatches. The audit runs at the code default carryover weight 1.0; the stored weight and the weighted path are not audited (narrowed). The database is used only for one pivot read (`PivotLearnerStateReader`, 20 of 20 fixture learners, 45 mastered spoken words read vs 45 by the oracle). Results and the mutation check: [`story-48-9-ver02-carryover-audit.md`](story-48-9-ver02-carryover-audit.md). The VER-02 binding text says "lag-threshold" without a definition; the record reads it as the CR-05 pivot threshold (`PIVOT_MASTERED_SPOKEN_MIN` 300), which no simulated learner reaches (maximum 4 mastered words), so that path is checked at the boundary only. **Proposed for the architect to ratify.**
- **Ratified 2026-12-23 (architect):** 48-9 lag-threshold reading (Epic 40 pivot trigger, boundary-checked); 48-10 latency recorded, not gated. AC6 and AC7 stay unticked until epic-close.
- **Story 48-10 (VER-03) built, 2026-12-23 (architect decisions, binding).** RBAC is the 48-2 route matrix (route-level, 18 of 18 passing, no screen). The rate limit is proved in process on the real Nest shell: 30 of 30 under budget accepted, request 31 refused with 429 on `POST /api/v1/client-errors`. The audio path is timed in process with GCS, TTS and cache stubbed: 1,000 cache-hit calls, p95 recorded as 0.0067 ms. **Narrowed (recorded, not weakened):** no GCS network latency, no CDN (out of v1), no distributed rate-limit counter, no load run. `apps/backend/scripts/loadTest.yml` stays inert; `artillery` is not added and is a post-v1 enhancement. The architect set no audio millisecond ceiling, so the p95 is recorded, not gated; **Ratified (architect, 2026-12-23): record-only latency, CDN out of v1.** Results: [`story-48-10-ver03-rbac-rate-latency.md`](story-48-10-ver03-rbac-rate-latency.md).
- **Epic 48 integration totals, 2026-12-23 (after 48-9 and 48-10).** `RUN_DB_WRITE_TESTS=1 npm run test:integration` in apps/backend: `Test Files 62 passed (62)`, `Tests 536 passed (536)`, 0 skipped. The epic-level ACs AC6 and AC7 stay unticked until `epic-close` reads the records above.

- **Epic 48 close, 2026-12-23 (owner final direction, applied as given; the architect's decisions applied, not re-decided).**
  - **Scope:** 45 and 47 closure is part of epic 48 in this PR. Owner final approval, 2026-12-23. Epic 45 and 47 `epic-status` was already `completed` (2026-12-22); their READMEs record the epic 48 re-run (HEAD `fdb51e48`). Limitations are narrowed on record, never by weakening an assertion.
  - **Technical items** are closed by the evidence in the stories and the Verification section. **Non-technical items** are OPERATING (owner runs them outside the epic) or NON-REQUIRED, with the record text below. They do not block the close.
  - **47 AC1 amended, 2026-12-23:** "Amended 2026-12-23: week-1 changed to week-2 to match the owner-recorded metric and `week2Retention.ts`. D5 superseded for AC1 only." Recorded in [`docs/epics/epic-47/README.md`](../epic-47/README.md) `## Owner decisions (recorded)`. Binding text not edited. Owner acknowledgement (OPERATING): "Owner acknowledgement, 2026-12-23: 47 AC1 reads week-2 registered retention as recorded in the 47 README."
  - **48-6 AC1 ticked (built and tested).** `decideRolloutStep` in `apps/backend/scripts/verify/rollout-hold-decision.ts` (commit `0a71b652`) is the pure per-step hold or proceed function. The numeric stop floor and baselines are OPERATING (owner sets them). Wiring into a live rollout is OPERATING. 48-6 AC2 is moved out to OPERATING on the same basis. Binding AC4 is ticked on this basis, and that tick is the one that rests on the owner's OPERATING classification of wiring; the owner confirms it.
  - **48-7 tone gate.** "48-7 walks the tone gate with TONE_SCORER stubbed; a real tone-gate pass is not claimed. Launch precondition (OPERATING): wire a production ToneScorer under epic 31-1 before any learner passes the gate."
  - **Bridge in-app link, NON-REQUIRED:** "No in-app link to /learn/bridge/transition; the owner names the link outside the epic. 48-7 covers the API."
  - **Chengyu sandhi** (`310fd944`, `8bbaf14e`) is applied; no record beyond the commit.
  - **48-8 deferred:** "Owner-run (OPERATING): staging rehearsal and 10/50/100 rollout run outside the epic. The in-repo flag-revert drill closes the in-repo part of AC2." The in-repo drill (`release-flag-revert-drill.test.ts`, 4 of 4) is ticked. Launch note L-2 in 48-8 is corrected: the pivot-status read answers 200 with flag OFF (commit `98c35b05`); the 404 wording was stale.
  - **48-12 deferred:** "VER-01 human tutor and beta-learner sign-off is OPERATING (owner executes outside the epic). Agent rehearsals in docs/epics/epic-48/evidence/48-12 are not sign-off." AC5 moved out as OPERATING.
  - **Production FeatureFlag ON rows (O-0):** "Launch precondition (OPERATING): four production FeatureFlag rows ON with an empty cohort before deploy."
  - **Live staging seed run (48-3):** classified OPERATING at this close, by the same rule as the staging rehearsal. This classification is the close's own; the owner confirms it.
  - **Epic status:** `completed-with-gaps`, named gap AC5. Reason: AC5 is not delivered in this repo, and the epic-close check (`scripts/epic-close.mjs`) requires an unticked epic AC to carry `completed-with-gaps`. The owner may ask for `completed` only if the check's rule is changed; that change is out of this docs run.
  - **Template note (corrected 2026-12-23):** the `## Decisions` and `## Launch preconditions` sections are in `docs/templates/epic-readme-template.md` (checked 2026-12-23), so no template change is needed for this pack.

## Design note (UI epics only)

UI: none new (binding UI scope). Story 48-11 captures the existing `/learn/goal-router` surface against its design doc at `apps/frontend/src/features/goal-router/docs/design.md`. This pack specifies no component set; the state list belongs to that design doc.

---

Back to the index: [Epic Plan 25-49](../../planning/epics-25-49.md)
