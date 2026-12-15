---
purpose: "Implementation spec for story 30.2 — additive storage migration for goal-router state on PhaseGate (Q4 approved 2026-12-15, option A1), shared type alignment, and OpenAPI for the phase-gate payload and proposed endpoints"
status: planned
last-verified: 2026-12-15
type: story
---

# Implementation 30-2: Storage Migration, Shared Type and OpenAPI

> **BR Reference:** [`docs/business-requirements/epic-30-goal-based-router/story-30-2-storage-migration-shared-type-and-openapi.md`](../../business-requirements/epic-30-goal-based-router/story-30-2-storage-migration-shared-type-and-openapi.md)
> **Last Updated:** December 15, 2026
> **Status:** planned — M1; unblocked for implementation (owner decision Q4 approved 2026-12-15 —
> option A1; Q8 approved 2026-12-15)

## Technical Scope

An additive nullable migration on Prisma `PhaseGate` for the router's goal state (owner decision Q4
approved 2026-12-15, option A1) — `weeklyStudyHours Int?`, `syllabusPreference String?`,
`goalObjective String?`, optional raw answers `goalHorizon String?`, `handwritingTolerance String?`;
the alternative `LearnerGoal` table was not chosen — shared `PhaseGate` type alignment (from 30.1);
and OpenAPI for the existing phase-gate payload and the proposed goal-router endpoints.

Measured 2026-12-15: `PhaseGate` (`apps/backend/prisma/schema.prisma:273-300`) has `track String?`
(`:279`), `toneGatePassed` (`:283`), `toneGatePassedAt` (`:284`) — no goal columns. `LearnerProfile`
is retired. OpenAPI `/v1/progression/phase-gate` GET 200 is a bare `type: object`
(`apps/backend/src/shared/docs/openapi.yaml:637-638`).

**Files:**

- `apps/backend/prisma/schema.prisma` — update: additive nullable columns on `PhaseGate` (Q4
  approved 2026-12-15, option A1) — the goal-router fields
- `apps/backend/prisma/migrations/<timestamp>_add_goal_router_fields/migration.sql` — **NEW**:
  hand-written additive SQL with a commented reversal
- `apps/backend/prisma/migrations/<timestamp>_add_goal_router_fields/__tests__` / schema assertion
  tests — update: schema/migration assertion coverage
- `packages/shared-types/src/index.ts` — update: optional `PhaseGate` fields from 30.1
- `apps/backend/src/shared/docs/openapi.yaml` — update: `/v1/progression/phase-gate` returned fields;
  proposed goal-router endpoints documented when implemented (30.3/30.6)
- seed-count gate / reduced fixtures — update only if a new table changes `EXPECTED_TABLE_COUNTS`
  (Epic 29 precedent: 26→27)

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
`LearnerTrackService.setTrack`. Migrations are hand-written additive SQL with a commented reversal,
validated by `prisma validate` + schema/migration assertion tests; the migration is applied only to
the Neon dev branch (opt-in, as Epic 29 did).

## Architecture Integration

```
Prisma PhaseGate (additive columns) ──► shared PhaseGate type (packages/shared-types)
        │                                      │
        │                                      └──► usePhaseGate / frontend read
        └──► OpenAPI /v1/progression/phase-gate payload (documented fields)
             + proposed goal-router endpoints (30.3, 30.6)
```

## Technical Challenges & Solutions

**None yet** — this is a planned story. Known constraints: additive-only migration; no `track` on
`User`; `LearnerProfile` is retired and must not be revived.

### Doc Truth-Check

- [x] Endpoints match `ROUTE_PATTERNS` in `packages/shared-constants/src/index.js` (path + verb copied
      verbatim) — verified 2026-12-15:
      `progressionPhaseGate: "/v1/progression/phase-gate"` (`:19`, GET + PUT); the goal-router
      endpoints are proposed, not in `ROUTE_PATTERNS`; no goal-router route exists
- [x] Feature/module/component names verified against `apps/backend/src/modules/` (16 modules) and
      `apps/frontend/src/features/` (15 features)
- [x] Data source (static JSON vs Postgres/API) matches the backing service/repository code —
      `PhaseGate` is Postgres via Prisma (`schema.prisma:273-300`)
- [x] All relative markdown links resolve
- [x] Last Updated / Last Update date is current (same commit as the edit) — 2026-12-15

## Testing Implementation

Planned verification (not yet run — story is `planned`):

| Check                                                               | Result            |
| ------------------------------------------------------------------- | ----------------- |
| `prisma validate` + schema/migration assertion tests                | not run (planned) |
| Migration apply + row-default check on the Neon dev branch (opt-in) | not run (planned) |
| Shared type alignment typecheck                                     | not run (planned) |
| OpenAPI schema check                                                | not run (planned) |
