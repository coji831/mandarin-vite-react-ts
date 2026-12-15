---
purpose: "Story 30.8 — the Epic 30 verification artifact: full 36-row decision matrix, preview-does-not-commit, session/history, not-sure intent, guest semantics and a11y evidence"
status: planned
last-verified: 2026-12-15
type: story
---

# Story 30.8: Epic 30 Verification Artifact

**Last Updated:** December 15, 2026

## Description

**As a** maintainer,
**I want** one verification artifact recording the full 36-row decision matrix, the
preview-does-not-commit evidence, the session/history evidence, the not-sure intent evidence and the
guest/a11y evidence,
**So that** Epic 30 can close on measured facts rather than narrative.

## Business Value

The epic's close criteria name the verification artifact explicitly: "verification artifact with the
full decision matrix and the preview-does-not-commit test". This story produces the structured record
that closes AC1–AC4 against measured commands and results, following the repo's artifact naming
convention `<type>-<epic>-<story>.<ext>`.

Not all evidence exists yet: Slice 0 (30.0 docs) landed 2026-12-15 and the 12 owner decisions were
APPROVED 2026-12-15 (Q8: M1 30-1…30-5 unblocked for implementation; M2 30-6…30-8 blocked). M1
(30.1–30.5) landed 2026-12-15 — 30.0…30.5 `completed` and 30-2…30-4 DB-verified on the Neon dev
branch 2026-12-15 (30.5 `completed` 2026-12-15 after the AC9 re-slice; its former M2 additions are
owned by Stories 30.6/30.7) — with the 36-row matrix, decision API, guest storage and
wizard surface in the tree; M2 (30.6 preview, 30.7 post-gate wiring) is blocked on Epics 35/38 and
Story 29-6 (and 29-3/29-5 → 34 → 31 → Q11). The artifact is written only after the evidence runs —
never pre-filled with claimed passes. Matrix, not-sure intent, guest and registered DB history
evidence exist from M1 test output (`goal-router.test.ts` 4/4, `learner-track.test.ts` 1/1,
progression parity 41/41 on the Neon dev branch 2026-12-15); the real preview and post-gate
evidence requires 30.6/30.7. Epic close waits for M2; no verification artifact exists yet.

## Acceptance Criteria

- [ ] An artifact following `<type>-<epic>-<story>.<ext>` records the **full 36-row decision-matrix
      expansion** (30 `standard_hsk`, 6 `fast_casual`) with the table-test command and exit code
      (AC1). _Verify: artifact + command output._
- [ ] The artifact records **preview-does-not-commit evidence** (AC3, M2): preview → `PhaseGate.track`
      unchanged / no history row; RTL no-POST/no-storage-write; commit → exactly one POST and one
      `goal_router` history row; the preview endpoint has no mutating Prisma call. _Verify: commands + exit codes._
- [ ] The artifact records **session-boundary + `LearnerTrackHistory` evidence**
      (`source = "goal_router"`, `previousTrack = null`) and **"not sure" intent evidence**
      (`goalObjective = "not_sure"` + changeable-later copy) (AC2/AC4). _Verify: DB integration test
      (opt-in `RUN_DB_WRITE_TESTS=1`) + RTL copy test._
- [ ] The artifact records **guest-semantics evidence** (session-local choice, no server write,
      sign-in handoff) and **a11y/RTL state-matrix evidence** (all surface states). _Verify: test
      output + a11y check results._
- [ ] The artifact records the **premise-correction doc check**: the epic wording matches the
      corrected premises (no spine `Stepper` requirement, no "Storybook-first", no Epic 28 preview
      dependency). _Verify: grep-based doc test or recorded grep._
- [ ] The close record states the dependency result (Epics 35/38 providers; Story 29-6 / 29-3 / 29-5
      → 34 → 31 → Q11) and any remaining carry-forward. _Verify: the implementation README close
      section._

## Business Rules

1. **Evidence is measured, not narrative.** Every claim carries a command and an exit code.
2. **No artifact claims a pass before it is run.** The artifact is written after implementation.
3. **Do not claim AC3 with fake content.** Preview evidence requires the real Epic 35/38 providers.
4. **Carry-forwards go into the receiving epic's own file** (Epics 35/38 for preview providers; Epic
   29 for the gate link), not only into this artifact.
5. **M2 remains blocked (Q8 approved 2026-12-15):** M1 evidence may be recorded from the landed M1
   stories (30-0…30-5 `completed`, 30-2…30-4 DB-verified on the Neon dev branch 2026-12-15; 30-5
   `completed` 2026-12-15 after the AC9 re-slice — its former M2 additions are owned by 30.6/30.7);
   full close waits for M2 (Epics 35/38 and Story 29-6, and 29-3/29-5 → 34 → 31 → Q11).

## Related Issues

- **Epic 30: Goal-Based Router** _(link to [`README.md`](README.md))_ (Parent)
- **Story 30.0: Slice 0 — BR Pack, Implementation Spec, Design Spec and Premise Corrections** _(link to [`story-30-0-br-pack-design-spec-and-premise-corrections.md`](story-30-0-br-pack-design-spec-and-premise-corrections.md))_ (Predecessor — the design spec and premise corrections)
- **Story 30.1: Decision Matrix, Shared Constants and Types** _(link to [`story-30-1-decision-matrix-shared-constants-and-types.md`](story-30-1-decision-matrix-shared-constants-and-types.md))_ (Evidence source — 36-row table test)
- **Story 30.3: Goal-Router Backend API** _(link to [`story-30-3-goal-router-backend-api.md`](story-30-3-goal-router-backend-api.md))_ (Evidence source — history and intent)
- **Story 30.4: Guest and Session-Boundary Semantics** _(link to [`story-30-4-guest-and-session-boundary-semantics.md`](story-30-4-guest-and-session-boundary-semantics.md))_ (Evidence source — guest and session boundary)
- **Story 30.5: Goal-Router Wizard Surface** _(link to [`story-30-5-goal-router-wizard-surface.md`](story-30-5-goal-router-wizard-surface.md))_ (Evidence source — RTL/a11y state matrix)
- **Story 30.6: Preview-Both-Loops Provider Seam and Real Sample** _(link to [`story-30-6-preview-both-loops-provider-seam.md`](story-30-6-preview-both-loops-provider-seam.md))_ (Evidence source — preview-does-not-commit)
- **Story 30.7: Post-Gate Flow Wiring** _(link to [`story-30-7-post-gate-flow-wiring.md`](story-30-7-post-gate-flow-wiring.md))_ (Evidence source — post-gate navigation)
- **Implementation 30.8** _(link to [`../../issue-implementation/epic-30-goal-based-router/story-30-8-epic-30-verification-artifact.md`](../../issue-implementation/epic-30-goal-based-router/story-30-8-epic-30-verification-artifact.md))_ (Mirrored implementation record)
- **Epic 35: Standard HSK Loop** _(link to [`../../planning/epics/epic-35.md`](../../planning/epics/epic-35.md))_ (Carry-forward receiver — preview provider)
- **Epic 38: Fast Casual Loop** _(link to [`../../planning/epics/epic-38.md`](../../planning/epics/epic-38.md))_ (Carry-forward receiver — preview provider)

## Implementation Status

- **Status**: planned — partially M1, fully M2. M1 landed 2026-12-15 (30-0…30-5 completed, 30-2…30-4
  DB-verified on the Neon dev branch 2026-12-15; 30-5 `completed` after the 2026-12-15 AC9 re-slice
  — its former M2 additions are owned by 30.6/30.7; browser capture pending); the M1
  fix pass (`ed7210bd`, `b00fa4d5`, `f5582d20`) and the design-gate post-implementation browser
  capture of `/learn/goal-router` remain to be recorded in Story 30.8; no Epic 30 verification
  artifact has been written yet.
- **PR**: TBD
- **Merge Date**: TBD
- **Key Commit**: TBD
