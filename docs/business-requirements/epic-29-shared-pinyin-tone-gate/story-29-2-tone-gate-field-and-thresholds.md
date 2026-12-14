---
purpose: "Story 29.2 — server-side toneGatePassed field on the learner record and the GATE_THRESHOLDS tone-gate constant"
status: planned
last-verified: 2026-12-14
type: story
---

# Story 29.2: `toneGatePassed` Field and `GATE_THRESHOLDS`

**Last Updated:** December 14, 2026

## Description

**As the** platform,
**I want** the gate pass stored server-side on the learner record and its threshold recorded once in
`GATE_THRESHOLDS`,
**So that** enforcement is server-side and the threshold is not a magic number.

## Business Value

BM-3 ([business-model.md:147](../../business/business-model.md)) requires enforcement "server-side
(`tone_gate_passed` on the learner record), never a client flag". The learner record is the Prisma
`PhaseGate` model (`apps/backend/prisma/schema.prisma:253-275`): it has `userId`, `track` and the
phase fields, but **no** tone-gate field. The shared TypeScript `PhaseGate` interface
(`packages/shared-types/src/index.ts:13-35`) lacks both `track` and any tone-gate field — a drift this
story closes for the fields the gate relies on.

The epic also requires the pass threshold to be "a BR-time decision recorded in `GATE_THRESHOLDS`".
`GATE_THRESHOLDS` (`apps/backend/src/config/gate-thresholds.ts`) currently holds six phase-gate
constants (IME score, character count, comprehension score/ratio/question count, qualification
question count) and **no tone-gate key**. The threshold value is an open owner decision (TBD) and is
not invented in this doc.

## Acceptance Criteria

- [ ] `PhaseGate` gains `toneGatePassed` (Boolean, default `false`) and `toneGatePassedAt` (DateTime?),
      added by one hand-written migration; no other table gains a tone field. _Verify: `schema.prisma` +
      migration SQL; existing rows read `false`._
- [ ] `GATE_THRESHOLDS` gains the tone-gate threshold constant(s) and the value is the owner's BR-time
      decision (TBD); no literal threshold appears in service code. _Verify: grep for the constant use;
      code review._
- [ ] The shared `PhaseGate` type in `packages/shared-types/src/index.ts` reflects `track` and
      `toneGatePassed` (and `toneGatePassedAt` if exposed), closing the Prisma/shared drift for the gate.
      _Verify: type-check + shared type test._
- [ ] The field is never set from a client request body; only the gate orchestrator (29.3) writes it
      server-side. _Verify: controller/service review; test that a client-supplied boolean is ignored._
- [ ] A unit/integration test asserts the default `false` and that the threshold is read from
      `GATE_THRESHOLDS`. _Verify: Vitest run._
- [ ] No route is added by this story; `ROUTE_PATTERNS` is unchanged. _Verify: grep
      `packages/shared-constants/src/index.js`._

## Business Rules

1. **Server-side only.** `toneGatePassed` lives on the learner record; a client flag is never
   enforcement (BM-3).
2. **One threshold home.** The value is recorded in `GATE_THRESHOLDS`, never hard-coded; the value is
   TBD pending owner decision.
3. **Narrow schema change.** Only `PhaseGate` changes; guests keep no persisted learner row.
4. **Additive and default-safe.** Every existing learner reads `false` until they pass the gate.
5. **No route here.** The guard and any gate endpoint are Stories 29.3/29.4.

## Related Issues

- **Epic 29: Shared Pinyin & Tone Gate** _(link to [`README.md`](README.md))_ (Parent)
- **Story 29.0: Slice 0 — BR Pack, Design Spec and BM-3 Doc Test** _(link to [`story-29-0-br-pack-and-bm3-doc-test.md`](story-29-0-br-pack-and-bm3-doc-test.md))_ (Predecessor — records the threshold TBD)
- **Story 29.3: Gate Scoring Orchestrator (No Fallback)** _(link to [`story-29-3-scoring-orchestrator.md`](story-29-3-scoring-orchestrator.md))_ (Consumer — writes the field)
- **Story 29.4: `RequireToneGateGuard`, Error Contract and Guest Gate Token** _(link to [`story-29-4-require-tone-gate-guard.md`](story-29-4-require-tone-gate-guard.md))_ (Consumer — reads the field)
- **Story 27.3: Learner Track and Append-Only History** _(link to [`../epic-27-lexical-mastery-spine/story-27-3-learner-track-and-history.md`](../epic-27-lexical-mastery-spine/story-27-3-learner-track-and-history.md))_ (Precedent — `PhaseGate.track` migration)

## Implementation Status

- **Status**: planned
- **PR**: TBD
- **Merge Date**: TBD
- **Key Commit**: TBD
