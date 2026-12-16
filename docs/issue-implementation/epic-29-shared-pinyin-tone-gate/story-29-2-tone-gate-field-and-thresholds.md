---
purpose: "Implementation spec for story 29.2 — PhaseGate.toneGatePassed/toneGatePassedAt migration, GATE_THRESHOLDS tone-gate constant and shared PhaseGate type alignment"
status: completed
last-verified: 2026-12-15
type: story
---

# Implementation 29-2: `toneGatePassed` Field and `GATE_THRESHOLDS`

> **BR Reference:** [`docs/business-requirements/epic-29-shared-pinyin-tone-gate/story-29-2-tone-gate-field-and-thresholds.md`](../../business-requirements/epic-29-shared-pinyin-tone-gate/story-29-2-tone-gate-field-and-thresholds.md)
> **Last Updated:** December 15, 2026
> **Status:** completed — owner-approved threshold 2026-12-14; schema, migration, threshold constant and shared type landed; migration apply and existing-row default verification (AC1) verified against the Neon dev branch 2026-12-14; AC4 re-sliced 2026-12-15 (delivered "no client write" part kept; orchestrator-writes clause → Story 29-3 ACs)

## Technical Scope

Add the server-side gate state to the learner record, add the gate threshold constant to the single
threshold config, and align the shared `PhaseGate` TypeScript type with the fields the gate relies on.
No route and no client change.

Measured 2026-12-14 (before this story's additive fields): Prisma `PhaseGate`
(`apps/backend/prisma/schema.prisma:273`) has `userId @unique`, `track String?`, phase fields and
retention fields — no tone-gate field. The shared `PhaseGate` interface
(`packages/shared-types/src/index.ts:13-49` then; `:55-102` at current lines) has neither `track`
nor a tone-gate field.
`GATE_THRESHOLDS` (`apps/backend/src/config/gate-thresholds.ts`) holds six phase-gate constants and
no tone-gate key.

**Files:**

- `apps/backend/prisma/schema.prisma` — update: `toneGatePassed Boolean @default(false)`,
  `toneGatePassedAt DateTime?` on `PhaseGate` (as built)
- `apps/backend/prisma/migrations/20261214122000_add_tone_gate_passed/migration.sql` — **NEW**:
  hand-written additive migration (header + commented reversal)
- `apps/backend/src/config/gate-thresholds.ts` — update: `TONE_GATE_MIN_CORRECT_PAIRS: 16`
  (owner-approved 2026-12-14); six existing constants unchanged
- `packages/shared-types/src/index.ts` — update: optional additive `track`, `toneGatePassed`,
  `toneGatePassedAt` on `PhaseGate`; `isPhaseGate` unchanged
- `apps/backend/src/modules/tone-gate/__tests__/tone-gate-config.test.ts` — **NEW**: 8 tests for the
  threshold, schema/migration defaults, shared type and ignored client-supplied boolean

## Implementation Details

### Schema delta (as built)

| Model       | Field              | Type      | Default | Purpose                                         |
| ----------- | ------------------ | --------- | ------- | ----------------------------------------------- |
| `PhaseGate` | `toneGatePassed`   | Boolean   | `false` | server-side gate pass (BM-3 `tone_gate_passed`) |
| `PhaseGate` | `toneGatePassedAt` | DateTime? | null    | when the pass was recorded (audit/ordering)     |

Written only by the gate orchestrator (Story 29.3); never set from a client request body. The
hand-written migration is additive-only and the default `false` means every existing row reads
unpassed without a backfill.

### Threshold constant (as built)

`GATE_THRESHOLDS` is the single home for the threshold ("no magic numbers in service code" — the
file's own contract). **Owner-approved 2026-12-14:**
`GATE_THRESHOLDS.TONE_GATE_MIN_CORRECT_PAIRS = 16` (16 of 20 = 80%); pass rule
`correctPairs >= threshold`. The six existing phase-gate constants are unchanged.

### Shared type alignment (as built)

`PhaseGate` in `packages/shared-types/src/index.ts` gains the fields it was missing relative to the
Prisma model for the gate: `track?: string | null`, `toneGatePassed?: boolean`,
`toneGatePassedAt?: string | null`. Additive/optional only, so `isPhaseGate` and the existing
~15 fixture literals need no churn; the guest sentinel (`createGuestPhaseGate()` →
`id: "guest-unlocked"`, `isGuest: true`) stays valid.

## Architecture Integration

```
Prisma PhaseGate (toneGatePassed, toneGatePassedAt)  ──read by──►  29.4 RequireToneGateGuard
        ▲                                                          │
        └──written only by── 29.3 Gate scoring orchestrator        └──► study-queue routes (Epics 35/38)

GATE_THRESHOLDS  ──read by──►  29.3 orchestrator (pass rule)
packages/shared-types PhaseGate  ──consumed by──►  frontend + backend TypeScript
```

## Technical Challenges & Solutions

**Problem:** the shared `PhaseGate` type has drifted from Prisma — Prisma has `track`
(`schema.prisma:279`) while `packages/shared-types/src/index.ts` (then `:13-49`; current `:55-102`)
did not, and neither had a tone-gate field. **Solution:** Story 29.2 aligns the shared type additively (`track`,
`toneGatePassed`, optional timestamp) so the gate field and the track field the router uses share one
shape without fixture churn.

**Problem:** BM-3 names `tone_gate_passed` while the TypeScript/Prisma convention is camelCase.
**Solution:** the Prisma field is `toneGatePassed` (camelCase model field); the docs use the BM-3 name
when quoting BM-3 and the code name when describing code.

**Problem:** the threshold value was an open owner decision. **Solution:** the owner fixed
`TONE_GATE_MIN_CORRECT_PAIRS = 16` on 2026-12-14; it is recorded once in `GATE_THRESHOLDS` and pinned
by the test.

**Problem:** `prisma migrate dev` refuses on this repo and there was no test DB to apply the
migration. **Solution:** the migration is hand-written additive SQL with a commented reversal and
validated by `npx prisma validate` + the schema/migration assertion test; under the owner direction
(2026-12-14) it was applied to the Neon **dev** branch (isolated from prod) with
`prisma migrate deploy` only, and the existing-row defaults were verified by direct DB query.

### Doc Truth-Check

- [x] Endpoints match `ROUTE_PATTERNS` in `packages/shared-constants/src/index.js` (path + verb copied
      verbatim) — no route added; `ROUTE_PATTERNS` unchanged by this story
- [x] Feature/module/component names verified against `apps/backend/src/modules/` (17 modules;
      16 at the 2026-12-14 check) and `apps/frontend/src/features/` (16 features; 15 at the
      2026-12-14 check) — `PhaseGate` is in
      `apps/backend/prisma/schema.prisma`; config in `apps/backend/src/config/gate-thresholds.ts`; tests
      in the existing `tone-gate` module
- [x] Data source (static JSON vs Postgres/API) matches the backing service/repository code — Postgres
      `PhaseGate` via Prisma; threshold from the TS config constant
- [x] All relative markdown links resolve
- [x] Last Updated / Last Update date is current (same commit as the edit) — 2026-12-14; re-verified 2026-12-15 (Epic 27–30 reconciliation pass — date still current)

## Testing Implementation

| Check                                                                                           | Result                                                                                                                                                                                                                                                       |
| ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `npx vitest run src/modules/tone-gate/__tests__/tone-gate-config.test.ts` (from `apps/backend`) | 1 file, 8 tests passed, exit 0 (2026-12-14)                                                                                                                                                                                                                  |
| `npx prisma validate` (from `apps/backend`)                                                     | exit 0 — schema valid                                                                                                                                                                                                                                        |
| `npx prisma generate` (from `apps/backend`)                                                     | exit 0 — Prisma Client v7.8.0 regenerated with the new `PhaseGate` fields                                                                                                                                                                                    |
| `npm run typecheck --workspace=@mandarin/backend`                                               | exit 0                                                                                                                                                                                                                                                       |
| `npx tsc --noEmit -p tsconfig.json` (from `packages/shared-types`)                              | exit 0 — shared `PhaseGate` type-checks; type test passes                                                                                                                                                                                                    |
| `npm run typecheck:prisma --workspace=@mandarin/backend`                                        | exit 2 — pre-existing unrelated failure `prisma/seed.ts(595,50)` (`loadJson<any>` → `CharacterTagsFile`); no new error from this change                                                                                                                      |
| Test: default `false` + migration SQL additive/reversal                                         | pass — schema block regex + migration assertions in the 8-test file                                                                                                                                                                                          |
| Test: threshold read from `GATE_THRESHOLDS` (single home, value 16)                             | pass — threshold + six legacy constants pinned                                                                                                                                                                                                               |
| Test: client-supplied `toneGatePassed` is ignored by the existing update path                   | pass — repository payload asserted without `toneGatePassed`/`toneGatePassedAt`                                                                                                                                                                               |
| `npx prisma migrate status` → `npm run db:migrate:deploy` (dev branch, 2026-12-14)              | 2 pending migrations (`add_tone_gate_drill`, `add_tone_gate_passed`); deploy exit 0 — both applied; re-run status exit 0 (`Database schema is up to date!`)                                                                                                  |
| Migration applies; existing `PhaseGate` rows read `false` (DB)                                  | **passed** (2026-12-14) — `information_schema` query (Backend Engineer DB verification, 2026-12-14) shows `toneGatePassed` boolean NOT NULL default `false`, `toneGatePassedAt` nullable timestamp; all 6 existing `PhaseGate` rows: 6/6 `false`, 6/6 `null` |
| `npm run db:seed` second run + DB integration test (`RUN_DB_WRITE_TESTS=1`)                     | exit 0 — `ToneGateDrill: 0 inserted, 20 unchanged`; `tone-gate-seed.test.ts` 1/1 passed; `foundations-service.test.ts` 4/4 passed (incl. `tonePairs` = 6)                                                                                                    |
| `npm run check:module-boundaries` / `npm run format:check:changed`                              | exit 0 / exit 0                                                                                                                                                                                                                                              |

## Implementation Status

- **Status**: completed — implementation landed 2026-12-14; migration apply and the existing-row
  default check (AC1) verified against the Neon dev branch 2026-12-14.
- **PR**: #71
- **Merge Date**: 2026-12-15
- **Key Commit**: a5d1cbcf — `feat(story-29-2): add toneGatePassed field and tone-gate thresholds`;
  verification `2716aadf` — `docs(story-29-2): record dev-db migration verification`

> **Note:** PR / Merge Date stay literal `TBD` until the epic ships as one PR; Key Commit is backfilled
> from git history.
