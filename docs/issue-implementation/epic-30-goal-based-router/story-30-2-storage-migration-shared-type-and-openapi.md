---
purpose: "Implementation spec for story 30.2 — additive storage migration for goal-router state on PhaseGate (Q4 approved 2026-12-15, option A1), shared type alignment, and OpenAPI for the phase-gate payload and proposed endpoints"
status: completed
last-verified: 2026-12-15
type: story
---

# Implementation 30-2: Storage Migration, Shared Type and OpenAPI

> **BR Reference:** [`docs/business-requirements/epic-30-goal-based-router/story-30-2-storage-migration-shared-type-and-openapi.md`](../../business-requirements/epic-30-goal-based-router/story-30-2-storage-migration-shared-type-and-openapi.md)
> **Last Updated:** December 15, 2026
> **Status:** completed — schema, hand-written migration SQL, OpenAPI `PhaseGate` payload and
> contract tests landed 2026-12-15 (`ce904559`; endpoint OpenAPI docs completed in `71e521a2`);
> shared-type `syllabusPreference` narrowed in fix `2174e7f5` (2026-12-15); shared-types tsc,
> backend typecheck/lint and backend unit 84 files / 861 tests passed; migration apply +
> existing-row check verified against the Neon dev branch 2026-12-15. **Re-slice note (2026-12-15):**
> BR 30-2 AC4 was re-sliced to its delivered part (`PhaseGate` schema + the implemented
> `POST /v1/goal-router/decisions`); the preview-endpoint documentation clause moved to Epics 35/38
> with the deferred Story 30.6.

## Technical Scope

An additive nullable migration on Prisma `PhaseGate` for the router's goal state (owner decision Q4
approved 2026-12-15, option A1) — `weeklyStudyHours Int?`, `syllabusPreference String?`,
`goalObjective String?`, optional raw answers `goalHorizon String?`, `handwritingTolerance String?`;
the alternative `LearnerGoal` table was not chosen — shared `PhaseGate` type alignment (from 30.1);
and OpenAPI for the phase-gate payload and the goal-router decision endpoint.

Measured 2026-12-15 (after landing): `PhaseGate` (`apps/backend/prisma/schema.prisma:273-307`) now
carries `track String?` (`:279`), `weeklyStudyHours Int?` (`:282`), `syllabusPreference String?`
(`:283`), `goalObjective String?` (`:284`), `goalHorizon String?` (`:285`),
`handwritingTolerance String?` (`:286`), `toneGatePassed` (`:290`) and `toneGatePassedAt` (`:291`).
`LearnerProfile` is retired. OpenAPI `PhaseGate` references are at
`apps/backend/src/shared/docs/openapi.yaml:835` / `:868` (GET / PUT `/v1/progression/phase-gate`,
`:820`).

**Files:**

- `apps/backend/prisma/schema.prisma` — update: five additive nullable columns on `PhaseGate`
  (`:282-286`, Q4 approved 2026-12-15, option A1)
- `apps/backend/prisma/migrations/20261215120000_add_goal_router_fields/migration.sql` — **NEW**:
  hand-written additive SQL with a commented reversal
- `apps/backend/src/modules/goal-router/__tests__/goal-router-fields-migration.test.ts` — **NEW**:
  schema/migration assertion test (five nullable columns, additive-only, commented reversal, `track`
  / `User` untouched)
- `apps/backend/src/modules/goal-router/__tests__/goal-router-openapi.test.ts` — **NEW**: OpenAPI
  contract test (PhaseGate schema + GET/PUT refs; goal-router endpoint assertions added in 30-3)
- `packages/shared-types/src/index.ts` — update: optional `PhaseGate` fields (landed in 30.1 commit);
  fix `2174e7f5` narrows `PhaseGate.syllabusPreference` to `GoalSyllabusPreference | null`
  (`"2025"`)
- `apps/backend/src/shared/docs/openapi.yaml` — update: `PhaseGate` schema + GET/PUT 200 refs;
  `POST /v1/goal-router/decisions` documented in 30-3 (`:3148`); preview endpoint remains M2
- no seed-count change — columns only, no new table (`EXPECTED_TABLE_COUNTS` unchanged)

## Implementation Details

### Approved columns (Q4 approved 2026-12-15 — option A1)

| Column                            | Type      | Values / meaning                                         | Written when                     |
| --------------------------------- | --------- | -------------------------------------------------------- | -------------------------------- |
| `weeklyStudyHours`                | `Int?`    | mapped from `horizon` (7/5/3/2); null = not set          | router commit (same transaction) |
| `syllabusPreference`              | `String?` | only `"2025"` (HSK 3.0) offered (Q3 approved 2026-12-15) | router commit                    |
| `goalObjective`                   | `String?` | `"certification"` \| `"everyday"` \| `"not_sure"`        | router commit                    |
| `goalHorizon` (optional)          | `String?` | raw answer (prefill/telemetry)                           | router commit                    |
| `handwritingTolerance` (optional) | `String?` | raw answer (prefill/telemetry)                           | router commit                    |

`track` remains `String?` with no Prisma enum and is written only through
`LearnerTrackService.setTrack`. The hand-written migration adds only the five nullable columns
(no drop/rename/re-type, no row rewrite) and carries a commented reversal; under the owner
direction (2026-12-15) it was applied to the Neon **dev** branch (isolated from prod) with
`prisma migrate deploy` only.

## Architecture Integration

```
Prisma PhaseGate (five additive nullable columns, schema.prisma:282-286)
        │
        ├──► shared PhaseGate type (packages/shared-types) ──► usePhaseGate / frontend read
        └──► OpenAPI PhaseGate schema (GET/PUT /v1/progression/phase-gate refs)
             + GET /v1/goal-router/decisions (documented in 30.3; ROUTE_PATTERNS.goalRouterDecisions)
```

## Technical Challenges & Solutions

**Problem:** `prisma migrate dev` refuses to run on this repository (an earlier migration was edited
after being applied, so Prisma offers only a reset). **Solution:** the migration is hand-written
additive SQL with a commented reversal (`20261215120000_add_goal_router_fields/migration.sql`),
covered by `goal-router-fields-migration.test.ts` (schema + SQL column/type assertions, additive-only,
reversal comment present).

**Problem:** the repository has no dedicated test database for this environment and `.env.local`
points at the shared Neon dev branch. **Solution:** under the owner direction (2026-12-15) the
migration was applied to the Neon **dev** branch (isolated from prod) with `prisma migrate deploy`
only; `prisma migrate status` re-run reports `Database schema is up to date!`, the five columns are
present and nullable with no defaults, all 6 existing `PhaseGate` rows read null for every new
column, `track` is untouched, `User` has no `track` column and `LearnerProfile` remains absent. The
schema/migration assertion test and the backend unit suite (84 files / 861 tests) pass.

**Problem:** `GET /v1/progression/phase-gate` returned the full row with `track` and
`toneGatePassed` while OpenAPI's 200 schema was a bare `type: object`. **Solution:** a `PhaseGate`
schema now documents the row (including the five goal-router fields) and both GET and PUT 200
responses reference it; the goal-router decision endpoint is documented in 30.3.

### Doc Truth-Check

- [x] Endpoints match `ROUTE_PATTERNS` in `packages/shared-constants/src/index.js` (path + verb copied
      verbatim) — verified 2026-12-15:
      `progressionPhaseGate: "/v1/progression/phase-gate"` (`:19`, GET + PUT);
      `goalRouterDecisions: "/v1/goal-router/decisions"` (`:38`, POST, added in 30-3);
      `GET /v1/goal-router/preview` is **proposed** (M2, 30.6) and not in `ROUTE_PATTERNS`
- [x] Feature/module/component names verified against `apps/backend/src/modules/` (**17** modules,
      including `goal-router`) and `apps/frontend/src/features/` (**16** features, including
      `goal-router`)
- [x] Data source (static JSON vs Postgres/API) matches the backing service/repository code —
      `PhaseGate` is Postgres via Prisma (`schema.prisma:273-307`)
- [x] All relative markdown links resolve
- [x] Last Updated / Last Update date is current (same commit as the edit) — 2026-12-15

## Testing Implementation

Verification (2026-12-15):

| Check                                                                                                            | Result                                                                                                                                                                                                                                                                                                                                          |
| ---------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Backend full unit suite (includes migration + OpenAPI contract tests)                                            | 84 files / 861 tests passed (engineer gate after fix, 2026-12-15)                                                                                                                                                                                                                                                                               |
| Schema + migration assertion test (`goal-router-fields-migration.test`)                                          | pass — five nullable columns (`Int?` / `String?`), additive-only SQL, commented reversal, `track`/`User` untouched                                                                                                                                                                                                                              |
| OpenAPI contract test (`goal-router-openapi.test.ts`)                                                            | pass — `PhaseGate` schema + GET/PUT refs; goal-router endpoint assertions (added in 30-3)                                                                                                                                                                                                                                                       |
| Shared type alignment typecheck                                                                                  | pass — root `npm run typecheck` passed; shared-types tsc passed after fix `2174e7f5` (engineer gate)                                                                                                                                                                                                                                            |
| Backend typecheck / lint                                                                                         | passed (engineer gate after fix, 2026-12-15)                                                                                                                                                                                                                                                                                                    |
| `npx prisma migrate status` → `npm run db:migrate:deploy --workspace=@mandarin/backend` (dev branch, 2026-12-15) | 1 pending migration (`20261215120000_add_goal_router_fields`); deploy exit 0 — applied; re-run status exit 0 (`Database schema is up to date!`); `_prisma_migrations` row finished and not rolled back                                                                                                                                          |
| Columns + existing-row check on the Neon dev branch (2026-12-15)                                                 | **passed** — `information_schema` shows `weeklyStudyHours` integer nullable and `syllabusPreference` / `goalObjective` / `goalHorizon` / `handwritingTolerance` text nullable, all with no default; `PhaseGate.track` still nullable text; 6/6 existing rows read null for every new column; `User.track` absent, `LearnerProfile` table absent |
| `EXPECTED_TABLE_COUNTS` ripple                                                                                   | none — columns only, no new table                                                                                                                                                                                                                                                                                                               |

## Implementation Status

- **Status**: completed — implementation landed 2026-12-15 (`ce904559`); shared-type narrowing
  in fix `2174e7f5` (2026-12-15); schema/migration/OpenAPI/type checks pass (shared-types tsc,
  backend typecheck/lint and backend unit 84 files / 861 tests passed); migration apply +
  existing-row query verified against the Neon dev branch 2026-12-15 (`prisma migrate deploy`
  exit 0, status up to date, columns nullable, 6/6 existing rows null)
- **PR**: #72
- **Merge Date**: 2026-12-15
- **Key Commit**: ce904559 — `feat(story-30-2): add goal-router PhaseGate migration and OpenAPI`
  (goal-router endpoint OpenAPI documentation completed in 71e521a2, Story 30-3; shared-type
  narrowing in fix `2174e7f5`, 2026-12-15)

> **Note:** PR / Merge Date stay literal `TBD` until the epic ships as one PR; Key Commit is backfilled
> from git history.
