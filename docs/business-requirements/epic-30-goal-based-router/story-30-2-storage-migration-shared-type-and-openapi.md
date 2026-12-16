---
purpose: "Story 30.2 — additive storage migration for goal-router state on the learner record, shared PhaseGate type fields, and OpenAPI for the phase-gate payload and proposed goal-router endpoints"
status: completed
last-verified: 2026-12-15
type: story
---

# Story 30.2: Storage Migration, Shared Type and OpenAPI

**Last Updated:** December 15, 2026

## Description

**As the** platform,
**I want** the router's goal state stored on the learner record with typed shared fields and a
documented phase-gate payload,
**So that** the router has a persistent home and the contract does not drift.

## Business Value

The router's four new concepts have no storage slot today: `weeklyStudyHours` (also Epic 37's
dependency — configurable, default 2 h, `docs/planning/epics/epic-37.md:39,47`), the syllabus
preference, the "not sure" intent, and the raw answers needed for re-run prefill/telemetry. Neither
`weeklyStudyHours` nor `syllabusPreference` nor `goalObjective` exists in `schema.prisma`, the shared
types, the API or OpenAPI (measured 2026-12-15).

The approved shape (Q4 APPROVED 2026-12-15, option A1 — owner approved the recommended default) is
an additive nullable extension of `PhaseGate`, which already carries `track`
(`apps/backend/prisma/schema.prisma:279`) and is already read by `GET /v1/progression/phase-gate`
and `usePhaseGate`. That GET returns the full row with `track` (and `toneGatePassed`) on the wire;
at the pre-M1 baseline OpenAPI's 200 schema was a bare `type: object`
(`apps/backend/src/shared/docs/openapi.yaml:637-638` — that range is now the `/v1/auth/logout`
response schema) — this story closed that drift too with the `PhaseGate` schema (`:141`, GET/PUT
refs at `:835`/`:868`, path `:820`). The shared
`PhaseGate` type (`packages/shared-types/src/index.ts:55-102`) must match the migrated columns.
Migrations are hand-written additive SQL with a commented reversal, per the repo's practice. This
story is **M1**, unblocked for implementation (Q4 and Q8 approved 2026-12-15).

## Acceptance Criteria

- [x] An additive nullable migration on `PhaseGate` adds the approved goal-router columns (Q4
      approved 2026-12-15, option A1): `weeklyStudyHours Int?`, `syllabusPreference String?`,
      `goalObjective String?`, plus optional raw answers `goalHorizon String?` and
      `handwritingTolerance String?`; `track` stays written only via
      `LearnerTrackService.setTrack(..., TRACK_SOURCES.GOAL_ROUTER)`. Hand-written SQL with a
      commented reversal. _Verify: `prisma validate` + schema/migration assertion test; migration
      apply verified on the Neon dev branch._ **Verified against the Neon dev branch (2026-12-15):**
      schema (`apps/backend/prisma/schema.prisma:282-286`), hand-written migration
      `20261215120000_add_goal_router_fields` (commented reversal) and the
      `goal-router-fields-migration.test.ts` assertion test landed; backend 84 files / 861 tests
      passed. `npx prisma migrate status` reported 1 pending migration; under the owner direction
      (2026-12-15) `npm run db:migrate:deploy --workspace=@mandarin/backend` exited 0 on the Neon
      **dev** branch and a re-run of `prisma migrate status` exited 0 reporting the schema up to
      date; `_prisma_migrations` shows `20261215120000_add_goal_router_fields` finished and not
      rolled back.
- [x] Existing rows keep valid defaults (nullable = null); `PhaseGate.track` is untouched; no `track`
      (or pedagogy) column is added to `User`; `LearnerProfile` is not revived. _Verify: row query on
      the dev branch + schema review._ **Verified against the Neon dev branch (2026-12-15):**
      `information_schema.columns` shows all five new `PhaseGate` columns nullable with no default
      (`weeklyStudyHours` integer, `syllabusPreference` / `goalObjective` / `goalHorizon` /
      `handwritingTolerance` text) and `PhaseGate.track` still nullable text; all 6 existing
      `PhaseGate` rows read null for every new column and `track` remains null on all 6; `User` has no
      `track` column and no `LearnerProfile` table exists.
- [x] The shared `PhaseGate` type fields (from 30.1) match the migrated columns; `isPhaseGate` is
      unchanged so existing fixtures stay valid. _Verify: typecheck + tests._ **2026-12-15:**
      verified — shared type optional fields match the five columns; `isPhaseGate` unchanged; root
      typecheck and existing fixtures pass. **Fix pass (`ed7210bd`, 2026-12-15):** shared-type
      `syllabusPreference` narrowed to `GoalSyllabusPreference | null` (`"2025"`), matching the
      approved closed set; shared-types tsc and backend typecheck/lint passed; backend unit 84 files
      / 861 tests passed.
- [x] OpenAPI documents the `GET /v1/progression/phase-gate` returned fields (pre-M1 baseline: a
      bare `type: object` at `openapi.yaml:637-638` — now the `/v1/auth/logout` response schema —
      with `track` and `toneGatePassed` undocumented; closed by the `PhaseGate` schema at `:141`)
      and the proposed goal-router endpoints once implemented (30.3/30.6). _Verify: OpenAPI schema +
      test._ **2026-12-15:** verified — `PhaseGate` schema added (`:141`) and referenced from GET and
      PUT `/v1/progression/phase-gate` (`openapi.yaml:820`, refs at `:835` / `:868`); the
      implemented `POST /v1/goal-router/decisions` endpoint is documented (30.3, `:3148`); the
      preview endpoint remains M2/unimplemented and is not documented. **Re-sliced 2026-12-15
      (completed for its delivered part; AC stays ticked for that part):** the delivered OpenAPI
      scope — `PhaseGate` schema + the implemented `POST /v1/goal-router/decisions` — is verified;
      the "proposed goal-router endpoints once implemented (30.6)" preview-endpoint documentation
      clause moved to **Epics 35/38** with the deferred Story 30.6 (no preview endpoint is
      implemented or documented; original clause preserved above).
- [x] Any schema/table-count ripple is accounted for (Epic 29 precedent: `EXPECTED_TABLE_COUNTS`
      26→27 for the new model); the relevant test suites stay green. _Verify: check suite output._
      **2026-12-15:** verified — columns only (no new table; `EXPECTED_TABLE_COUNTS` unchanged);
      backend full unit 84 files / 861 tests passed; schema/migration and OpenAPI contract tests pass.

## Business Rules

1. **Additive only.** Nullable columns (or a new table); no change to existing columns.
2. **Hand-written migration.** Additive SQL with a commented reversal; `prisma validate` and the
   schema/migration assertion tests validate it.
3. **The single track writer is unchanged.** `track` is still written only through
   `LearnerTrackService.setTrack`.
4. **DB checks stay on the Neon dev branch** (never production), opt-in as Epic 29 did.
5. **Owner decision Q4 is approved (2026-12-15).** The migration ships the approved option A1
   shape (nullable `PhaseGate` columns); the alternative `LearnerGoal` table was not chosen.

## Related Issues

- **Epic 30: Goal-Based Router** _(link to [`README.md`](README.md))_ (Parent)
- **Story 30.1: Decision Matrix, Shared Constants and Types** _(link to [`story-30-1-decision-matrix-shared-constants-and-types.md`](story-30-1-decision-matrix-shared-constants-and-types.md))_ (Predecessor — shared types)
- **Story 30.3: Goal-Router Backend API** _(link to [`story-30-3-goal-router-backend-api.md`](story-30-3-goal-router-backend-api.md))_ (Successor — writes the new fields)
- **Implementation 30.2** _(link to [`../../issue-implementation/epic-30-goal-based-router/story-30-2-storage-migration-shared-type-and-openapi.md`](../../issue-implementation/epic-30-goal-based-router/story-30-2-storage-migration-shared-type-and-openapi.md))_ (Mirrored implementation record)
- **Epic 27: Lexical & Mastery Spine** _(link to [`../epic-27-lexical-mastery-spine/README.md`](../epic-27-lexical-mastery-spine/README.md))_ (Dependency — `PhaseGate` and `LearnerTrackHistory` substrate)
- **Epic 37: Speaking Guardrail** _(link to [`../../planning/epics/epic-37.md`](../../planning/epics/epic-37.md))_ (Consumer — `weeklyStudyHours`)

## Implementation Status

- **Status**: completed — schema, hand-written migration SQL, OpenAPI `PhaseGate` payload and
  contract tests landed 2026-12-15 (backend 84 files / 861 tests passed; shared-types tsc and
  backend typecheck/lint passed after fix `ed7210bd`); migration apply and existing-row check
  verified against the Neon dev branch 2026-12-15 (`prisma migrate deploy` exit 0, status up to
  date, columns nullable, 6/6 existing rows null)
- **PR**: #72
- **Merge Date**: 2026-12-15
- **Key Commit**: 7c769956 — `feat(story-30-2): add goal-router PhaseGate migration and OpenAPI`
  (goal-router endpoint OpenAPI documentation completed in 49989efd, Story 30-3; shared-type
  narrowing in fix `ed7210bd`, 2026-12-15)
