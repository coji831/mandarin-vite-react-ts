---
purpose: "Story 30.8 — the Epic 30 verification artifact: full 36-row decision matrix, M1 preview-does-not-commit, session/history, not-sure intent, guest semantics and a11y evidence; completed 2026-12-15 for the M1 scope (real-provider preview evidence moved to Epics 35/38)"
status: completed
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

Slice 0 (30.0 docs) landed 2026-12-15 and the 12 owner decisions were APPROVED 2026-12-15 (Q8: M1
30-1…30-5 unblocked for implementation; M2 blocked). M1 (30.1–30.5) landed 2026-12-15 — 30.0…30.5
`completed` and 30-2…30-4 DB-verified on the Neon dev branch 2026-12-15 (30.5 `completed` 2026-12-15
after the AC9 re-slice) — with the 36-row matrix, decision API, guest storage and wizard surface in
the tree. **Scope transfer (recorded 2026-12-15):** the owner moved the blocked M2 scope to its
natural owners — Story 30.6 (preview-both-loops real sample + provider seam) → Epics 35/38, Story
30.7 (post-gate flow wiring) → Epic 29 — so Epic 30 can close on its M1 scope; this story (30.8)
completes now for the M1-delivered evidence. The artifact is written only after the evidence runs —
never pre-filled with claimed passes. The record is
[`story-30-8-epic-30-verification-artifact.md`](../../issue-implementation/epic-30-goal-based-router/story-30-8-epic-30-verification-artifact.md)
(the surviving record per Epic 26's Story 26-8 precedent — `verification-artifacts/` is gitignored).

## Acceptance Criteria

- [x] An artifact following `<type>-<epic>-<story>.<ext>` records the **full 36-row decision-matrix
      expansion** (30 `standard_hsk`, 6 `fast_casual`) with the table-test command and exit code
      (AC1). _Verify: artifact + command output._ **2026-12-15:** verified —
      `npm run test --workspace=@mandarin/shared-constants` → 5 files / 42 tests passed (exit 0); the
      36-row table test is `packages/shared-constants/src/__tests__/goal-router.test.js` ("asserts
      all 36 rows of the approved matrix (30 standard_hsk, 6 fast_casual)").
- [x] **Amended 2026-12-15 (scope transfer):** the artifact records the **M1 preview-does-not-commit
      evidence** (AC3, M1 scope): RTL preview/back paths with no decision POST and no storage write;
      `useLoopPreviews` returns both previews `null` with no network call; honest `EmptyState`;
      commit → one POST and one `goal_router` history row. The **real-provider**
      preview-does-not-commit evidence is moved to **Epics 35/38** with Story 30.6 (recorded
      2026-12-15). _Verify: RTL tests + hook test + artifact record._ **2026-12-15:** verified — see
      the implementation record (RTL test names and `useLoopPreviews.test.ts`).
- [x] The artifact records **session-boundary + `LearnerTrackHistory` evidence**
      (`source = "goal_router"`, `previousTrack = null`) and **"not sure" intent evidence**
      (`goalObjective = "not_sure"` + changeable-later copy) (AC2/AC4). _Verify: DB integration test
      (opt-in `RUN_DB_WRITE_TESTS=1`) + RTL copy test._ **2026-12-15:** verified — Neon dev branch
      DB evidence: `goal-router.test.ts` 4/4, `learner-track.test.ts` 1/1, `quiz-progression-parity`
      41/41; `goalObjective: "not_sure"`, `track: "standard_hsk"`, history `source: "goal_router"`;
      RTL changeable-later copy test.
- [x] The artifact records **guest-semantics evidence** (session-local choice, no server write,
      sign-in handoff) and **a11y/RTL state-matrix evidence** (all surface states). _Verify: test
      output + a11y check results._ **2026-12-15:** verified — localStorage
      `pinyinpal.goalRouter.v1` + handoff, no server write; `pages.a11y.test.tsx` auto-includes the
      route; `design:lint` 0; `design-audit:foundation` PASS 0/665; `design-audit` full
      271/394/665 pre-existing baseline.
- [x] The artifact records the **premise-correction doc check**: the epic wording matches the
      corrected premises (no spine `Stepper` requirement, no "Storybook-first", no Epic 28 preview
      dependency). _Verify: grep-based doc test or recorded grep._ **2026-12-15:** verified — grep of
      `docs/planning/epics/epic-30.md` recorded in the artifact.
- [x] The close record states the dependency/scope-transfer result: 30-6 → Epics 35/38; 30-7 → Epic
      29; carry-forwards recorded in the receiving files (Epics 35/38 and 29), and any remaining
      carry-forward. _Verify: the implementation README close section._ **2026-12-15:** verified —
      `## Incoming from Epic 30 (recorded 2026-12-15)` in `epic-35.md` and `epic-38.md`, and the new
      section in `epic-29.md`.

## Business Rules

1. **Evidence is measured, not narrative.** Every claim carries a command and an exit code.
2. **No artifact claims a pass before it is run.** The artifact is written after implementation.
3. **Do not claim AC3 with fake content.** The real-provider preview evidence requires the real Epic
   35/38 providers and is carried with Story 30.6 (moved to Epics 35/38, 2026-12-15); this story
   records only the M1 read-only preview evidence.
4. **Carry-forwards go into the receiving epic's own file** (Epics 35/38 for preview providers; Epic
   29 for the gate link), not only into this artifact.
5. **Scope transfer (recorded 2026-12-15):** 30-6 (preview real sample + provider seam) → Epics
   35/38; 30-7 (post-gate flow wiring) → Epic 29; 30-8 completes here for the M1 scope. The Epic 30
   AC3 binding text carries the same dated scope-transfer note.

## Related Issues

- **Epic 30: Goal-Based Router** _(link to [`README.md`](README.md))_ (Parent)
- **Story 30.0: Slice 0 — BR Pack, Implementation Spec, Design Spec and Premise Corrections** _(link to [`story-30-0-br-pack-design-spec-and-premise-corrections.md`](story-30-0-br-pack-design-spec-and-premise-corrections.md))_ (Predecessor — the design spec and premise corrections)
- **Story 30.1: Decision Matrix, Shared Constants and Types** _(link to [`story-30-1-decision-matrix-shared-constants-and-types.md`](story-30-1-decision-matrix-shared-constants-and-types.md))_ (Evidence source — 36-row table test)
- **Story 30.3: Goal-Router Backend API** _(link to [`story-30-3-goal-router-backend-api.md`](story-30-3-goal-router-backend-api.md))_ (Evidence source — history and intent)
- **Story 30.4: Guest and Session-Boundary Semantics** _(link to [`story-30-4-guest-and-session-boundary-semantics.md`](story-30-4-guest-and-session-boundary-semantics.md))_ (Evidence source — guest and session boundary)
- **Story 30.5: Goal-Router Wizard Surface** _(link to [`story-30-5-goal-router-wizard-surface.md`](story-30-5-goal-router-wizard-surface.md))_ (Evidence source — RTL/a11y state matrix)
- **Story 30.6: Preview-Both-Loops Provider Seam and Real Sample** _(link to [`story-30-6-preview-both-loops-provider-seam.md`](story-30-6-preview-both-loops-provider-seam.md))_ (Deferred 2026-12-15 — moved to Epics 35/38; real-provider preview evidence carried there)
- **Story 30.7: Post-Gate Flow Wiring** _(link to [`story-30-7-post-gate-flow-wiring.md`](story-30-7-post-gate-flow-wiring.md))_ (Deferred 2026-12-15 — moved to Epic 29; post-gate navigation evidence carried there)
- **Implementation 30.8** _(link to [`../../issue-implementation/epic-30-goal-based-router/story-30-8-epic-30-verification-artifact.md`](../../issue-implementation/epic-30-goal-based-router/story-30-8-epic-30-verification-artifact.md))_ (Mirrored implementation record)
- **Epic 35: Standard HSK Loop** _(link to [`../../planning/epics/epic-35.md`](../../planning/epics/epic-35.md))_ (Carry-forward receiver — preview provider)
- **Epic 38: Fast Casual Loop** _(link to [`../../planning/epics/epic-38.md`](../../planning/epics/epic-38.md))_ (Carry-forward receiver — preview provider)

## Implementation Status

- **Status**: completed — 2026-12-15, for the M1 scope after the owner-directed scope transfer (30-6
  → Epics 35/38; 30-7 → Epic 29). The verification-artifact record is
  [`story-30-8-epic-30-verification-artifact.md`](../../issue-implementation/epic-30-goal-based-router/story-30-8-epic-30-verification-artifact.md)
  (the surviving record; `verification-artifacts/` is gitignored). All ACs ticked against measured
  evidence; the design-gate post-implementation browser capture of `/learn/goal-router` was **not
  captured** and is recorded honestly as a close note/known limitation (not claimed).
- **PR**: #72
- **Merge Date**: 2026-12-15
- **Key Commit**: docs-only record for Story 30.8 on `epic-30-goal-based-router` (see the close
  commit `docs(epic-30): re-home M2 scope and close epic 30`).
