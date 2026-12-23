---
purpose: "Story 48-8 - gated rollout (10%, 50%, 100%) and the rollback rehearsal against the deployment runbook, with the 47 stop signal"
status: deferred
last-verified: 2026-12-23
type: story
---

# Story 48-8: Rollout and rollback rehearsal

**Status:** deferred (owner-run, 2026-12-23). The in-repo flag-revert drill closes the in-repo part of AC2. Owner-run (OPERATING): staging rehearsal and 10/50/100 rollout run outside the epic. Step 0 (production `FeatureFlag` rows) is an owner-run launch precondition, also OPERATING. Record: "Owner-run (OPERATING): staging rehearsal and 10/50/100 rollout run outside the epic. The in-repo flag-revert drill closes the in-repo part of AC2."

## Requirement

**As a** platform owner, **I want** the rollout and the rollback rehearsed before launch, **so that** a bad cohort can be reverted by a flag without data loss.

The runbook is `docs/guides/operations/deployment.md`, section `## Rollback` (line 482), with frontend rollback (line 484), backend rollback (line 501) and database migration rollback (line 526). The retirement note for the two-layer model is at line 503. Staging is owner-run; this story does not provision it.

### Step 0: launch precondition (before any rollout step)

Recorded 2026-12-23 (architect decision, owner final). Not a rollout step; the rollout cannot start until it is done.

- Production `FeatureFlag` rows `writing_surface_enabled`, `guardrail_nudges_enabled`, `bridge_enabled` and `month4_pivot_enabled` are ON with an empty cohort (an empty cohort means every signed-in learner). A missing row evaluates OFF.
- Set each row through `PUT /v1/admin/flags/:flagKey` (each write appends one `AuditLog` row), or through a reviewed one-off script. The seed is not the production path.
- Verify each row with a read before the deploy that carries 48-4. Record the four keys, the state read and the date in the Status below.
- Epic 48 README, section "Launch preconditions", holds the same requirement.

### Acceptance criteria

- [ ] The rollout runs 10%, then 50%, then 100%, each step gated by the 48-6 runner. **Owner-run** (owner actions O-2, O-3, O-4 below). Not performed; not ticked.
- [x] AC2, in-repo drill only: the rollback drill reverts a flag and confirms the product returns to the prior state without data loss (AC2 and VER-04). Proven on the test branch by `apps/backend/tests/integration/release-flag-revert-drill.test.ts` (`bridge_enabled`: ON, OFF, ON through `PUT /v1/admin/flags/:flagKey`). The same drill on staging is owner-run (O-1) and is not claimed here.
- [ ] The rehearsal is recorded: the flag, the step, the before and after state, and the date. **Owner-run for staging** (O-1). The in-repo drill record below is recorded; this line stays unticked until the staging rehearsal is recorded.

### Rules

- The stop signal is read from the 47 metrics (AC4), never from a manual call.
- The deployment runbook is changed only where the rehearsal proves a line wrong. The in-repo drill proved no line of `## Rollback` wrong, so `deployment.md` is unchanged.

## Verification

| Command                                                                                                                            | Result                                                                                                                                                                                                                                                                  |
| ---------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `RUN_DB_WRITE_TESTS=1 npm run test:integration -- tests/integration/release-flag-revert-drill.test.ts` (apps/backend, test branch) | `Test Files 1 passed (1)`, `Tests 4 passed (4)`, 0 skipped (2026-12-23)                                                                                                                                                                                                 |
| `RUN_DB_WRITE_TESTS=1 npm run test:integration` (apps/backend, full suite, test branch)                                            | `Test Files 63 passed (63)`, `Tests 540 passed (540)`, 0 skipped (2026-12-23, after the drill was added)                                                                                                                                                                |
| `npm run typecheck` (apps/backend)                                                                                                 | no errors printed (`tsc --noEmit`)                                                                                                                                                                                                                                      |
| `npm run lint` (apps/backend)                                                                                                      | no errors printed (`eslint .`)                                                                                                                                                                                                                                          |
| `npm run check:doc-links` (root)                                                                                                   | `doc links: 127 current · 127 baseline · 0 new · 0 stale · 937 scanned · 47 file(s) with breaks · ok`; `every one of the 127 unresolved link(s) is pinned`                                                                                                              |
| `npm run format:check` (root)                                                                                                      | red on pre-existing files from the 48-11 evidence commit (`docs/epics/epic-48/evidence/48-11/*.png` report "No parser could be inferred"; `states-manifest.json` and `touch-targets-375.json` warn). No 48-8 file is listed. Not fixed here; out of this story's scope. |
| `npm run db:test:run -- scripts/verify/query.ts scripts/verify/release-flags-state.sql` (apps/backend, test branch, read-only)     | four rows returned, all `is_enabled` true and `rollout_cohort` `[]`. This is the **test branch** state, not production; step 0 is not verified by this run.                                                                                                             |
| staging rehearsal (owner-run, record in this doc)                                                                                  | owner-run, not performed (O-1)                                                                                                                                                                                                                                          |

### flag-revert drill record

- **Flag:** `bridge_enabled` (route guard `ReleaseFlagGuard`; guest policy `follow`, so the guest read follows the row).
- **Environment:** the test branch only (`TEST_DATABASE_URL`, bound to `DATABASE_URL` by `tests/setup.ts`). Not staging, not production.
- **Date:** 2026-12-23.
- **Command:** `cd apps/backend && RUN_DB_WRITE_TESTS=1 npm run test:integration -- tests/integration/release-flag-revert-drill.test.ts`
- **Verbatim output (summary lines):**

  ```
   Test Files  1 passed (1)
        Tests  4 passed (4)
  ```

| Step            | Toggle via `PUT /v1/admin/flags/bridge_enabled` | Flag before -> after                | Guest `GET /v1/bridge/queue`                                                                  | Signed-in learner `GET /v1/bridge/queue` | Affected rows (`PathTransitionEvent`, `BridgeQueueItem`, `FeatureFlag`) and `AuditLog`                                                                                                                                                                                                                                                      |
| --------------- | ----------------------------------------------- | ----------------------------------- | --------------------------------------------------------------------------------------------- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1 ON (baseline) | `isEnabled: true`, `rolloutCohort: []`          | as found on the test branch -> true | 200 `{ "queue": null }`                                                                       | 200 with `queue`                         | baseline counts captured                                                                                                                                                                                                                                                                                                                    |
| 2 OFF (revert)  | `isEnabled: false`, `rolloutCohort: []`         | true -> false                       | 404 `NOT_FOUND`, message "Failed to access feature: not available" (`RELEASE_FLAG_OFF_ERROR`) | 404, same body                           | unchanged; `AuditLog` +1                                                                                                                                                                                                                                                                                                                    |
| 3 ON (restore)  | `isEnabled: true`, `rolloutCohort: []`          | false -> true                       | 200 `{ "queue": null }`                                                                       | 200 with `queue`                         | unchanged; `AuditLog` +1                                                                                                                                                                                                                                                                                                                    |
| 4 audit         | n/a                                             | n/a                                 | n/a                                                                                           | n/a                                      | three `FLAG_TOGGLE` rows for this run's admin actor (random id per run), `targetType` `feature_flag`, `targetId` `bridge_enabled`; `details` (asserted): step 1 `isEnabled` true; step 2 `previousIsEnabled` true, `isEnabled` false; step 3 `previousIsEnabled` false, `isEnabled` true; `rolloutCohort` and `previousRolloutCohort` empty |

- **Row counts:** the test asserts with `toEqual` that the three affected-table counts are unchanged across steps 2 and 3, and that `AuditLog` rises by exactly one per toggle. The test does not print the numeric counts; the record states the assertions that passed, not the numbers.
- **Audit row ids:** not printed by the test. The admin actor id is random per run; the three rows stay on the test branch as this run's evidence. `afterAll` restores `bridge_enabled` to ON on every exit path, including a failed run.

### Owner actions

Each row is an owner action. None was performed in this story; the "Dated record" column records when it was logged as owner-run. Replace it with the owner's date and result when it is done.

| ID  | Action                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | AC                 | Status                   | Dated record                                           |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ | ------------------------ | ------------------------------------------------------ |
| O-0 | Step 0: set the production `FeatureFlag` rows `writing_surface_enabled`, `guardrail_nudges_enabled`, `bridge_enabled`, `month4_pivot_enabled` to ON with an empty cohort, through `PUT /v1/admin/flags/:flagKey` or a reviewed one-off script. Then verify before the deploy that carries 48-4 with: `cd apps/backend && npx tsx scripts/verify/query.ts scripts/verify/release-flags-state.sql` with the owner's production `DATABASE_URL` set in their own shell (never printed or recorded). Pass: all four rows `is_enabled` true and `rollout_cohort` `[]`. | Step 0             | owner-run, not performed | logged 2026-12-23; owner to record date and state read |
| O-1 | Staging rehearsal of the flag-revert drill (the same `PUT` toggle OFF then ON, the surface 404 then 200, counts unchanged), recorded here with the flag, step, before and after, and date.                                                                                                                                                                                                                                                                                                                                                                       | AC3, AC2 (staging) | owner-run, not performed | logged 2026-12-23; owner to record the staging run     |
| O-2 | Rollout step 10%, gated by the 48-6 runner (stop signal read from the 47 metrics). Requires the VER-01 owner-run UAT with tutor sign-off as its precondition (epic 48 README).                                                                                                                                                                                                                                                                                                                                                                                   | AC1                | owner-run, not performed | logged 2026-12-23                                      |
| O-3 | Rollout step 50%, gated by the 48-6 runner.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | AC1                | owner-run, not performed | logged 2026-12-23                                      |
| O-4 | Rollout step 100%, gated by the 48-6 runner.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | AC1                | owner-run, not performed | logged 2026-12-23                                      |

## Launch notes (pivot acknowledge caller check, read-only, 2026-12-23)

The route `POST /v1/progression/pivot-preview/acknowledge` is gated behind `month4_pivot_enabled`. Callers in `apps/frontend/src`:

- `apps/frontend/src/features/readers/services/pivotStatusService.ts:44`: `acknowledgePivotPreview()`, the only client function for the route. No other frontend file calls the route.
- `apps/frontend/src/features/readers/hooks/usePivotStatus.ts:84`: `acknowledge` awaits it inside a `catch {}` that catches every rejection, including the 404 `RELEASE_FLAG_OFF`. It sets `acknowledgeFailed` and returns `false`. It does not crash.
- `apps/frontend/src/pages/learn/readers/ReadersPage.tsx:145-149` (`handleConfirmPivot`) and `:326-329` (renders the panel when `acknowledgeFailed`).

**404 handling:** a visible error. `PivotPreviewPanel` (`apps/frontend/src/features/readers/components/PivotPreviewPanel.tsx`, state `acknowledge-error`) shows the alert "Could not switch to clean hànzi" with a "Try switching again" button. Retry re-posts and gets 404 again while the flag stays OFF. **Launch note L-1:** a learner who confirms after the flag has been reverted sees that alert. It is not a crash; no frontend code was changed.

**Launch note L-2 (corrected 2026-12-23; closed by code, not open):** the status read `GET /v1/progression/pivot-status` is no longer gated by a 404. With `month4_pivot_enabled` OFF it answers 200 with the same empty pre-pivot body a guest gets (`apps/backend/src/modules/progression/nest/progression-nest.controller.ts`, `PivotStatusService.getStatusForRequest` in `apps/backend/src/modules/pivot/services/pivotStatus.ts`, `apps/backend/src/shared/docs/openapi.yaml`; commit `98c35b05`, "return the empty pivot status when the flag is off"). The earlier wording in this note (404, `usePivotStatus` error state, "Could not load your reader status") described the pre-`98c35b05` state and is withdrawn. The frontend contract for the flag-off body is covered in `apps/frontend/src/features/readers/services/__tests__/pivotStatusService.test.ts`. Only L-1 (acknowledge 404) remains.

## Status

- Commits: the drill test commit (`test(epic-48)`) and the 48-8 docs commit (`docs(epic-48)`) on `epic-48-release-readiness`; SHAs are derived at close. Not pushed.
- Not done / limitations:
  - Owner-run, not performed here: step 0 (O-0), the staging rehearsal (O-1), and the rollout steps 10%, 50% and 100% (O-2, O-3, O-4). Their ACs stay unticked. Story status is `deferred` because these remain owner-run (OPERATING).
  - The drill proves the revert on the test branch only, through the admin route and the app. It does not prove staging or production behaviour.
  - The drill's numeric row counts are asserted equal, not printed.
  - Launch note L-1 is open for the owner. Launch note L-2 is closed by code (see the corrected note above).
  - `format:check` was red on pre-existing 48-11 evidence files when this story was written. Resolved by commit `0360b108` (binary evidence excluded from the format check); the Tier 2 run at `fdb51e48` is PASS.
