---
purpose: "Story 29.3 — the gate scoring orchestrator over Epic 31's tone-pair scoring seam, with no fallback scoring path and guidance naming failing pairs"
status: planned
last-verified: 2026-12-15
type: story
---

# Story 29.3: Gate Scoring Orchestrator (No Fallback)

**Last Updated:** December 15, 2026

## Description

**As a** learner,
**I want** my 20 tone-pair drills scored from my audio with guidance naming the pairs I missed,
**So that** the pass means something and I know what to review.

## Business Value

The epic boundary is explicit: "No pass/fail stub may ship — a gate that measures nothing is worse than
no gate". AC2 requires the score to come from audio and requires a test that the gate has **no fallback
scoring path** when the scorer is unavailable. AC4 requires a learner below threshold to get
`retry with guidance` whose guidance **names the failing tone pairs**.

The scorer is Epic 31 (hybrid F0 + ASR scoring seam, product-gated on the Q11 validation pass; it needs
Epic 34's quota substrate). Neither exists yet: `apps/backend/src/modules/` has **17** modules
(including the `tone-gate` module landed in 29-1/29-4 and `goal-router`; 16 at the 2026-12-14
measurement) and none is an ASR/scoring module;
`ROUTE_PATTERNS` has no scoring endpoint (it declares `toneGateDrills` and `toneGateStatus` from
29-1/29-4; `toneGateAttempts = "/v1/tone-gate/attempts"` is the owner-approved 29-3 decision but is not
yet declared). Epic 29 owns the orchestration — calling 31's tone-pair seam per drill, aggregating
verdicts, comparing against `GATE_THRESHOLDS`, and producing the guidance payload; per-drill scoring
stays 31's.

## Acceptance Criteria

- [ ] The orchestrator calls Epic 31's tone-pair scoring seam for the 20 drills and aggregates per-pair
      verdicts against the threshold from `GATE_THRESHOLDS`. _Verify: integration test against 31's
      contract once 31 is green; threshold read from the constant._
- [ ] On a pass, the orchestrator sets `toneGatePassed = true` and `toneGatePassedAt` server-side on the
      learner record (registered learner). _Verify: DB assertion in integration test._
- [ ] On a below-threshold result, the response is `retry with guidance` and the guidance payload names
      every failing tone pair (pair id + pair text + tone pattern). _Verify: payload assertion — no
      score-only failure without failing-pair identity._
- [ ] **No fallback scoring path.** When Epic 31's scorer is unavailable or errors, the orchestrator
      returns an error and **never** a pass — asserted by a test (AC2). _Verify: Vitest test simulating
      scorer unavailability._
- [ ] No scoring stub, no mock scorer in the production path, and no client-side pass computation.
      _Verify: code review + grep in `apps/backend/src/`._
- [ ] Any endpoint used by the gate is declared in `ROUTE_PATTERNS`
      (`packages/shared-constants/src/index.js`) before it is documented; no endpoint is invented here.
      _Verify: grep `ROUTE_PATTERNS`._
- [ ] **Sole server-side writer of `toneGatePassed`** — only this orchestrator sets
      `toneGatePassed`/`toneGatePassedAt` on the learner record. **Re-sliced from Story 29-2 AC4
      (recorded 2026-12-15).** _Verify: controller/service review; no other module writes the field._
- [ ] **Guest token issuance-on-pass** — on a pass, the orchestrator issues the server-signed HttpOnly
      guest gate token (`toneGateToken`, `{ scope: "tone_gate", env }`, 24 h TTL). **Re-sliced from
      Story 29-4 AC3 (recorded 2026-12-15).** _Verify: token issue/verify tests; cookie set only on pass._

## Business Rules

1. **A gate that measures nothing is worse than no gate.** No stub, no fallback scorer, no optimistic
   pass.
2. **Guidance names failing pairs** (AC4) — the failure path is `retry with guidance`, not a dead end.
3. **Threshold from `GATE_THRESHOLDS`** — never inline.
4. **Ownership split:** 29 owns aggregation/threshold/guidance; 31 owns per-drill scoring.
5. **Blocked until 34 → 31 → Q11 are green.** No implementation before the scorer exists.

## Related Issues

- **Epic 29: Shared Pinyin & Tone Gate** _(link to [`README.md`](README.md))_ (Parent)
- **Story 29.1: 20-Item Minimal-Pair Drill Dataset** _(link to [`story-29-1-minimal-pair-dataset.md`](story-29-1-minimal-pair-dataset.md))_ (Predecessor — the 20 items scored)
- **Story 29.2: `toneGatePassed` Field and `GATE_THRESHOLDS`** _(link to [`story-29-2-tone-gate-field-and-thresholds.md`](story-29-2-tone-gate-field-and-thresholds.md))_ (Predecessor — field + threshold)
- **Story 29.4: `RequireToneGateGuard`, Error Contract and Guest Gate Token** _(link to [`story-29-4-require-tone-gate-guard.md`](story-29-4-require-tone-gate-guard.md))_ (Successor — consumes the pass state)
- **Story 29.7: Epic 29 Verification Artifact** _(link to [`story-29-7-verification-artifact.md`](story-29-7-verification-artifact.md))_ (Consumer — records no-fallback and guidance evidence)
- **Epic 31: ASR Pronunciation & Tone Feedback** _(link to [`../../planning/epics/epic-31.md`](../../planning/epics/epic-31.md))_ (Dependency — the scorer)

## Implementation Status

- **Status**: planned
- **PR**: #71
- **Merge Date**: 2026-12-15
- **Key Commit**: no commit on this branch
