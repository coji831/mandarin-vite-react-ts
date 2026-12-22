---
purpose: "Story 47-9: admin-guarded KPI endpoint GET /v1/admin/telemetry/kpis, the KpiReport type in packages/shared-types, and the AdminGuard prerequisite (isAdmin claim)."
status: completed
last-verified: 2026-12-22
type: planning
---

# Story 47-9: KPI endpoint and KpiReport type

**Status:** completed

## Requirement

**As an** admin, **I want** one endpoint that returns every KPI report section, **so that** the reports page reads one contract.

Route: `GET /v1/admin/telemetry/kpis`, admin-guarded (owner default). New `ROUTE_PATTERNS` entry
`adminTelemetryKpis` in `packages/shared-constants/src/index.js`. Error code `LOAD_ERROR`, message
"Failed to load telemetry KPIs".

### Prerequisite: admin role (minimal, additive)

The repo had no admin role. This story adds the smallest role that the guard needs:

- Prisma: migration `20261222140000_add_user_is_admin` adds `User.isAdmin BOOLEAN NOT NULL DEFAULT false`.
  Additive only; no column dropped or rewritten.
- `JwtService`: the access token carries `isAdmin` (default `false`). `TokenPayload.isAdmin` is optional, so
  a token minted before this change verifies with the claim absent and is treated as non-admin.
- `AuthService`: login and register pass `user.isAdmin` into the token; refresh re-reads the user, so a
  demoted admin loses the claim on the next refresh.
- `AdminGuard` (`apps/backend/src/nest/guards/admin.guard.ts`): 403 `FORBIDDEN` unless the claim is `true`;
  401 `MISSING_TOKEN` if no user was attached. The route applies `AuthGuard` first, so a missing token is
  refused there.
- Not included, by decision: no admin-creation endpoint, no UI, no role matrix. An admin is set in the
  database only.

**Epic 48 reconciliation:** Epic 48's Minimal RBAC (`docs/planning/epics/epic-48.md`, Boundary IN) names a
`User.role` column ("Learner" / "Admin") and says the F-07 split adds `User.role`. This story adds
`User.isAdmin` instead. Epic 48 must reconcile these: either derive `role` from `isAdmin`, or replace
`isAdmin` with `role` in one migration that also backfills it. The `isAdmin` field is the only role field in
the tree until 48 lands. Epic 48's doc is not changed here.

### Acceptance criteria

- [x] `KpiReport` type exported from `packages/shared-types` (`telemetry-kpi.ts`, re-exported from the index).
- [x] Route returns the `{success, data}` envelope with `KpiReport`.
- [x] Non-admin request is refused by the admin guard.
- [x] Failure returns `LOAD_ERROR` with the message above.

### Rules

- 48 owns the `/v1/admin/*` guard matrix over this route.

## Verification

| Command                                                            | Result                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| ------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run format:check`                                             | pass: all matched files use Prettier code style                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `npm run lint`                                                     | pass: 0 errors (32 pre-existing warnings, none in touched files)                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `npm run build`                                                    | pass (exit 0)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `npm run typecheck --workspace=@mandarin/backend`                  | pass (exit 0)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `npx vitest run` (guards, JWT claim, auth, telemetry, admin route) | pass: 16 files, 192 tests; AuthService isAdmin flow: 24 auth tests pass                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `npm run test:full`                                                | 5 backend tests fail in 4 files, and 1 frontend test fails in a full-load run. The 5 backend failures are the same on the 47-8 state before the history rebuild (stashed and re-run): `activity-event-taxonomy-only`, `activity-taxonomy-assertion`, `tone-gate-pass-writer`, `optional-auth-coverage`. They come from 47-1..47-8 code (withdrawn names in comments, a `userId?` field, a `toneGatePassed` fixture field). The frontend `AuthContext.phaseGateEviction` test passes in isolation and 47-9 touches no frontend file. |
| `npm test` (changed scope)                                         | red for the same two pre-existing activity taxonomy tests; the 47-9 suites pass (82 + 16 + 21 route-pattern tests)                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `npm run check:commit-message`                                     | run after the commit (gate 21)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |

## Status

- Landed: AdminGuard prerequisite (migration, token claim, auth path, guard, tests); `KpiReport` type; route
  constant; `KpiReportService` and pure `buildKpiReport` composer; `TelemetryKpiNestController` (`AuthGuard` +
  `AdminGuard`); `TelemetryModule` registered in `app.module.ts`.
- Error path: any failure while loading or composing the report returns 500 `LOAD_ERROR`
  "Failed to load telemetry KPIs", including `CrPsMissingRowError`. It is a failed report, not an unhandled
  page error.
- Not done / limitations:
  - Guardrail (47-6 weekly minutes and zero-output flag) and composition (47-7) sections are not in
    `KpiReport`. The shared type has no field for them. Their inputs (per-learner targets and composed queues)
    have no read adapter in 47-3.
  - Pivot learner state (`PivotLearnerRecord`) and the fixture-only CR/PS inputs have no read adapter.
    `cleanHanziAdoption`, `pivotChurnCohort` and the CR/PS rows other than CR-03 are therefore always
    `insufficient: true` in production until a learner-state adapter ships.
  - The service reads the whole `ActivityEvent` and `PathTransitionEvent` log in `[epoch, now)` on each request.
    That is acceptable for v1 volume but needs a window or cache before scale.
  - Epic 48 reconciliation: see the note under Prerequisite.
