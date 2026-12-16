---
purpose: "Story 29.2 — server-side toneGatePassed field on the learner record and the GATE_THRESHOLDS tone-gate constant"
status: completed
last-verified: 2026-12-15
type: story
---

# Story 29.2: `toneGatePassed` Field and `GATE_THRESHOLDS`

**Last Updated:** December 15, 2026

## Description

**As the** platform,
**I want** the gate pass stored server-side on the learner record and its threshold recorded once in
`GATE_THRESHOLDS`,
**So that** enforcement is server-side and the threshold is not a magic number.

## Business Value

BM-3 ([business-model.md:147](../../business/business-model.md)) requires enforcement "server-side
(`tone_gate_passed` on the learner record), never a client flag". The learner record is the Prisma
`PhaseGate` model (`apps/backend/prisma/schema.prisma:273`, line after this story's additive fields):
before this story it had `userId`, `track` and the phase fields, but **no** tone-gate field. The shared
TypeScript `PhaseGate` interface (`packages/shared-types/src/index.ts:55-102` at current lines; then
`:13-49`) lacked both `track` and any tone-gate field — a drift this story closes for the fields the
gate relies on (`track?` `:62`, `toneGatePassed?` `:84`, `toneGatePassedAt?` `:86`).

The epic also requires the pass threshold to be "a BR-time decision recorded in `GATE_THRESHOLDS`".
`GATE_THRESHOLDS` (`apps/backend/src/config/gate-thresholds.ts`) currently holds six phase-gate
constants (IME score, character count, comprehension score/ratio/question count, qualification
question count) and **no tone-gate key**. **Owner decision (2026-12-14):**
`GATE_THRESHOLDS.TONE_GATE_MIN_CORRECT_PAIRS = 16` (16 of 20 = 80%); pass = `correctPairs >= threshold`.

## Acceptance Criteria

- [x] `PhaseGate` gains `toneGatePassed` (Boolean, default `false`) and `toneGatePassedAt` (DateTime?),
      added by one hand-written migration; no other table gains a tone field. _Verify: `schema.prisma` +
      migration SQL; existing rows read `false`._ **Verified against the Neon dev branch (2026-12-14):**
      `20261214122000_add_tone_gate_passed` applied via `prisma migrate deploy` (exit 0);
      `prisma migrate status` exit 0 (`Database schema is up to date!`); `information_schema` query
      (Backend Engineer DB verification, 2026-12-14) shows `toneGatePassed` boolean NOT NULL default
      `false` and `toneGatePassedAt` nullable timestamp; DB
      query over all 6 existing `PhaseGate` rows: 6/6 `toneGatePassed = false`, 6/6
      `toneGatePassedAt = null`; only `PhaseGate` gained tone fields.
- [x] `GATE_THRESHOLDS` gains the tone-gate threshold constant(s) and the value is the owner's BR-time
      decision; no literal threshold appears in service code. _Verify: grep for the constant use;
      code review._ **2026-12-14:** `TONE_GATE_MIN_CORRECT_PAIRS: 16` added (owner-approved 16 of 20 =
      80%; pass = `correctPairs >= threshold`); the six existing constants are unchanged and the test
      pins the single declaration.
- [x] The shared `PhaseGate` type in `packages/shared-types/src/index.ts` reflects `track` and
      `toneGatePassed` (and `toneGatePassedAt` if exposed), closing the Prisma/shared drift for the gate.
      _Verify: type-check + shared type test._ **2026-12-14:** optional additive fields
      `track?: string | null`, `toneGatePassed?: boolean`, `toneGatePassedAt?: string | null`;
      `isPhaseGate` unchanged; shared-types `tsc --noEmit` exit 0.
- [x] The field is never set from a client request body; only the gate orchestrator (29.3) writes it
      server-side. _Verify: controller/service review; test that a client-supplied boolean is ignored._
      **2026-12-14:** no tone-gate write route exists; test passes an extra `toneGatePassed` through the
      existing phase-gate update path and asserts the repository payload never contains it. **Re-sliced
      2026-12-15 (delivered part verified; AC stays ticked for the delivered part):** this story
      verifies the delivered guarantee — never set from a client request body / no client write. The
      "only the gate orchestrator (29.3) writes it server-side" clause moved to **Story 29-3 ACs**
      (planned, blocked on 34 → 31 → Q11); no orchestrator exists in the tree (verified 2026-12-15).
- [x] A unit/integration test asserts the default `false` and that the threshold is read from
      `GATE_THRESHOLDS`. _Verify: Vitest run._ **2026-12-14:**
      `src/modules/tone-gate/__tests__/tone-gate-config.test.ts` — 8 tests passed.
- [x] No route is added by this story; `ROUTE_PATTERNS` is unchanged. _Verify: grep
      `packages/shared-constants/src/index.js`._ **2026-12-14:** `ROUTE_PATTERNS` untouched by this
      story (no diff to `packages/shared-constants`).

## Business Rules

1. **Server-side only.** `toneGatePassed` lives on the learner record; a client flag is never
   enforcement (BM-3).
2. **One threshold home.** The value is recorded in `GATE_THRESHOLDS`, never hard-coded; owner-approved
   2026-12-14: `TONE_GATE_MIN_CORRECT_PAIRS = 16` (16 of 20 = 80%; pass = `correctPairs >= threshold`).
3. **Narrow schema change.** Only `PhaseGate` changes; guests keep no persisted learner row.
4. **Additive and default-safe.** Every existing learner reads `false` until they pass the gate.
5. **No route here.** The guard and any gate endpoint are Stories 29.3/29.4.

## Related Issues

- **Epic 29: Shared Pinyin & Tone Gate** _(link to [`README.md`](README.md))_ (Parent)
- **Story 29.0: Slice 0 — BR Pack, Design Spec and BM-3 Doc Test** _(link to [`story-29-0-br-pack-and-bm3-doc-test.md`](story-29-0-br-pack-and-bm3-doc-test.md))_ (Predecessor — Slice 0 pack + BM-3 doc test)
- **Story 29.3: Gate Scoring Orchestrator (No Fallback)** _(link to [`story-29-3-scoring-orchestrator.md`](story-29-3-scoring-orchestrator.md))_ (Consumer — writes the field)
- **Story 29.4: `RequireToneGateGuard`, Error Contract and Guest Gate Token** _(link to [`story-29-4-require-tone-gate-guard.md`](story-29-4-require-tone-gate-guard.md))_ (Consumer — reads the field)
- **Story 27.3: Learner Track and Append-Only History** _(link to [`../epic-27-lexical-mastery-spine/story-27-3-learner-track-and-history.md`](../epic-27-lexical-mastery-spine/story-27-3-learner-track-and-history.md))_ (Precedent — `PhaseGate.track` migration)

## Implementation Status

- **Status**: completed — schema, migration, threshold constant and shared type landed 2026-12-14;
  migration apply and existing-row default verification (AC1) verified against the Neon dev branch
  2026-12-14: `prisma migrate deploy`, `prisma migrate status`, `PhaseGate` row query, and the
  `information_schema` query (Backend Engineer DB verification, 2026-12-14). AC4 re-sliced 2026-12-15
  (delivered "no client write" part kept; orchestrator-writes clause → Story 29-3).
- **PR**: #71
- **Merge Date**: 2026-12-15
- **Key Commit**: a5d1cbcf — `feat(story-29-2): add toneGatePassed field and tone-gate thresholds`;
  verification `2716aadf` — `docs(story-29-2): record dev-db migration verification`
