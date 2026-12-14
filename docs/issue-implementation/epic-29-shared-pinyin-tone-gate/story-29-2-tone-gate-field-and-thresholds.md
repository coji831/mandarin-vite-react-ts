---
purpose: "Implementation spec for story 29.2 — PhaseGate.toneGatePassed/toneGatePassedAt migration, GATE_THRESHOLDS tone-gate constant and shared PhaseGate type alignment"
status: planned
last-verified: 2026-12-14
type: story
---

# Implementation 29-2: `toneGatePassed` Field and `GATE_THRESHOLDS`

> **BR Reference:** [`docs/business-requirements/epic-29-shared-pinyin-tone-gate/story-29-2-tone-gate-field-and-thresholds.md`](../../business-requirements/epic-29-shared-pinyin-tone-gate/story-29-2-tone-gate-field-and-thresholds.md)
> **Last Updated:** December 14, 2026
> **Status:** planned — blocked on 34 → 31 → Q11

## Technical Scope

Add the server-side gate state to the learner record, add the gate threshold constant to the single
threshold config, and align the shared `PhaseGate` TypeScript type with the fields the gate relies on.
No route and no client change.

Measured 2026-12-14: Prisma `PhaseGate` (`apps/backend/prisma/schema.prisma:253-275`) has `userId @unique`,
`track String?`, phase fields and retention fields — no tone-gate field. The shared `PhaseGate`
interface (`packages/shared-types/src/index.ts:13-35`) has neither `track` nor a tone-gate field.
`GATE_THRESHOLDS` (`apps/backend/src/config/gate-thresholds.ts`) holds six phase-gate constants and
no tone-gate key.

**Files:**

- `apps/backend/prisma/schema.prisma` — update: `toneGatePassed Boolean @default(false)`,
  `toneGatePassedAt DateTime?` on `PhaseGate`
- `apps/backend/prisma/migrations/<timestamp>_add_tone_gate_passed/migration.sql` — **NEW**:
  hand-written migration (the repo's migration practice; path fixed at implementation)
- `apps/backend/src/config/gate-thresholds.ts` — update: tone-gate threshold constant(s); value TBD
- `packages/shared-types/src/index.ts` — update: add `track`, `toneGatePassed` (and
  `toneGatePassedAt` if exposed) to `PhaseGate`
- tests for the default value and the constant read — **NEW** (paths fixed at implementation)

## Implementation Details

### Schema delta (planned)

| Model       | Field              | Type      | Default | Purpose                                         |
| ----------- | ------------------ | --------- | ------- | ----------------------------------------------- |
| `PhaseGate` | `toneGatePassed`   | Boolean   | `false` | server-side gate pass (BM-3 `tone_gate_passed`) |
| `PhaseGate` | `toneGatePassedAt` | DateTime? | null    | when the pass was recorded (audit/ordering)     |

Written only by the gate orchestrator (Story 29.3); never set from a client request body.

### Threshold constant (planned)

`GATE_THRESHOLDS` is the single home for the threshold ("no magic numbers in service code" — the
file's own contract). The tone-gate constant name and **value** are fixed at BR time — the value is an
open owner decision and is **TBD** here.

### Shared type alignment (planned)

`PhaseGate` in `packages/shared-types/src/index.ts` gains the fields it is missing relative to the
Prisma model for the gate: `track` and `toneGatePassed` (and the timestamp if exposed). Additive only;
the guest sentinel (`createGuestPhaseGate()` → `id: "guest-unlocked"`, `isGuest: true`) stays valid.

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
(`schema.prisma:259`) while `packages/shared-types/src/index.ts:13-35` does not, and neither has a
tone-gate field. **Solution:** Story 29.2 aligns the shared type additively (`track`,
`toneGatePassed`, optional timestamp) so the gate field and the track field the router uses share one
shape.

**Problem:** BM-3 names `tone_gate_passed` while the TypeScript/Prisma convention is camelCase.
**Solution:** the Prisma field is `toneGatePassed` (camelCase model field); the docs use the BM-3 name
when quoting BM-3 and the code name when describing code.

### Doc Truth-Check

- [x] Endpoints match `ROUTE_PATTERNS` in `packages/shared-constants/src/index.js` (path + verb copied
      verbatim) — no route added; `ROUTE_PATTERNS` unchanged
- [x] Feature/module/component names verified against `apps/backend/src/modules/` and
      `apps/frontend/src/features/` — `PhaseGate` is in `apps/backend/prisma/schema.prisma`; config in
      `apps/backend/src/config/gate-thresholds.ts`; no module named
- [x] Data source (static JSON vs Postgres/API) matches the backing service/repository code — Postgres
      `PhaseGate` via Prisma; threshold from the TS config constant
- [x] All relative markdown links resolve
- [x] Last Updated / Last Update date is current (same commit as the edit) — 2026-12-14

## Testing Implementation

Planned verification (not yet run — blocked on 34 → 31 → Q11):

| Check                                                               | Result            |
| ------------------------------------------------------------------- | ----------------- |
| `npx prisma validate`                                               | not run (blocked) |
| Migration applies; existing `PhaseGate` rows read `false`           | not run (blocked) |
| Test: client-supplied `toneGatePassed` is ignored                   | not run (blocked) |
| Test: threshold read from `GATE_THRESHOLDS` (no literal in service) | not run (blocked) |
| Shared `PhaseGate` type-check passes                                | not run (blocked) |
