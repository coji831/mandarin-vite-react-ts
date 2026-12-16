---
purpose: "Story 30.0 — Slice 0: the Epic 30 BR pack, implementation spec, design spec, the 12 premise corrections in epic-30.md, and the 12 owner-approved decisions (2026-12-15); docs only"
status: completed
last-verified: 2026-12-15
type: story
---

# Story 30.0: Slice 0 — BR Pack, Implementation Spec, Design Spec and Premise Corrections

**Last Updated:** December 15, 2026

## Description

**As a** documentation owner,
**I want** the Epic 30 business requirements, implementation spec and design spec in the repository
with the epic's stale premises corrected,
**So that** the router's scope is reviewable before implementation and stale premises cannot steer
the code.

## Business Value

Epic 30 carries MVP-03 and the BM-4 dual-path shape, but its binding text
([epic-30.md](../../planning/epics/epic-30.md)) rested on twelve premises that the tree measured
false or stale on 2026-12-15: spine `Stepper` is not re-exported nor registered, page/feature
Storybook stories are retired, Epic 28 has no preview content, the HSK syllabuses are modelled as
`"2025"` / `"2021-draft"` (no HSK 2.0), `weeklyStudyHours` has no storage, `setTrack` defaults
`source` to `"manual"`, and the `Incoming from Epic 29` section was missing. Applying the corrections
before implementation is what keeps the BR pack honest.

This story delivers that Slice 0 pack: the epic BR README, one BR story file per story (30.0–30.8),
the mirrored implementation docs sharing the same file basenames, the design spec materialised from
the architect's plan and design brief, the twelve premise corrections applied to `epic-30.md`, and
the twelve product decisions recorded as owner-decision items — APPROVED 2026-12-15 with the
architect's recommended defaults (owner: "approve with the recommendation"). It also slices the epic
into M1 (30-1…30-5, unblocked for implementation on Epic 27's substrate) and M2 (30-6…30-8, blocked on
Epics 35/38 and Story 29-6, and 29-3/29-5 → 34 → 31 → Q11). Docs only: no production code, tests,
schema, route or UI is touched.

## Acceptance Criteria

- [x] The BR pack exists at `docs/business-requirements/epic-30-goal-based-router/` (README plus one
      story file per story, 30.0–30.8) and the mirrored implementation docs exist at
      `docs/issue-implementation/epic-30-goal-based-router/` with the same file basenames; every
      story carries an AC and a status from the epic vocabulary (30.0 `completed`; 30.1–30.8
      `planned`). _Verify: directory listing; every story link resolves._
- [x] `design-spec.md` materialises the architect's plan and design brief: dependency verdict SLICE
      (M1 now, M2 blocked), design brief (`archetype: wizard`, `focus`, measure `wizard` 720px,
      `provenance: none`, route `/learn/goal-router` approved Q7), the 18-component composition from
      `.github/component-registry.json`, the states / a11y / Storybook rule, the decision matrix (36
      paths), the timeline → `weeklyStudyHours` table, the data and API contract, the preview
      contract, ownership boundaries and the 12 owner-approved decisions (2026-12-15). _Verify: read
      the file against the architect brief sections._
- [x] The 12 premise corrections are applied to `docs/planning/epics/epic-30.md` (Stepper →
      `ProgressBar` + step-position text; Storybook-first → shared-component stories only; Epic 28
      preview removed, Epics 35/38 own real preview; `Incoming from Epic 29 (recorded 2026-12-14)`
      added; HSK naming → modelled `HSK_SYLLABUSES`; changeable-later vs Epic 41 recorded as owner
      decision Q6 (approved 2026-12-15);
      `weeklyStudyHours` / `setTrack` source-default annotated; AC3 M2-gated with the
      preview-does-not-commit definition; UI scope resolved by the design spec; date bumped and
      `UI-FIX-01` flagged as an external pack reference; Blocks cross-reference gap recorded;
      studied-item residual carried as a one-line BR note); `status: ratified` kept;
      `last-verified` bumped to 2026-12-15. _Verify: read the edited epic; grep for the old wording._
- [x] All 12 product decisions from the architect brief §8 (decision matrix, hours mapping, syllabus
      options, storage model, guest semantics, re-run direction vs Epic 41, route/settings, milestone
      slicing, preview approach, gate ordering/guard, "not sure" storage, studied-item residual) were
      recorded as owner-decision items with recommended defaults and are now APPROVED (2026-12-15,
      owner approved the recommended default — owner: "approve with the recommendation"); none was
      adopted silently before approval. _Verify: the BR README and design spec §11._
- [x] The doc checks owned by this link are run and reported truthfully (`npm run format:check`,
      `npm run check:doc-links`, `npm run check:system-map`, `npm run check:registry-stories`,
      `npm run check:page-inventory`). _Verify: exact results recorded in the mirrored implementation
      doc._
- [x] Docs only: no production code, test, schema, route or UI is touched; every path, name, count
      and endpoint in the pack is verified against the tree, and an endpoint not in `ROUTE_PATTERNS`
      is flagged as proposed rather than documented as existing. _Verify: `git status`; the doc
      truth-check in every file._

## Business Rules

1. **Docs only.** This story writes documentation; it writes no production code, test, schema, route
   or UI.
2. **Nothing is invented.** Every path, name, count and endpoint is verified against the tree; no
   endpoint is documented as existing unless it is in `ROUTE_PATTERNS`.
3. **Decisions are owner-approved.** All 12 owner decisions were APPROVED on 2026-12-15 (owner:
   "approve with the recommendation") with the architect's recommended defaults; no open
   owner-decision marker remains.
4. **Keep the epic's binding intent.** Only stale or measured-false premises are corrected;
   `status: ratified` is kept.
5. **M1 is unblocked; M2 is blocked.** No story is marked `completed` beyond this documentation
   slice; 30.1–30.8 are `planned`, with 30-1…30-5 unblocked for M1 implementation and 30-6…30-8
   blocked on Epics 35/38 and Story 29-6 (and 29-3/29-5 → 34 → 31 → Q11).

## Related Issues

- **Epic 30: Goal-Based Router** _(link to [`README.md`](README.md))_ (Parent)
- **Story 30.1: Decision Matrix, Shared Constants and Types** _(link to [`story-30-1-decision-matrix-shared-constants-and-types.md`](story-30-1-decision-matrix-shared-constants-and-types.md))_ (Successor — first M1 story)
- **Story 30.8: Epic 30 Verification Artifact** _(link to [`story-30-8-epic-30-verification-artifact.md`](story-30-8-epic-30-verification-artifact.md))_ (Consumer — records the premise-correction doc check)
- **Implementation 30.0** _(link to [`../../issue-implementation/epic-30-goal-based-router/story-30-0-br-pack-design-spec-and-premise-corrections.md`](../../issue-implementation/epic-30-goal-based-router/story-30-0-br-pack-design-spec-and-premise-corrections.md))_ (Mirrored implementation record)
- **Epic 29: Shared Pinyin & Tone Gate** _(link to [`../epic-29-shared-pinyin-tone-gate/README.md`](../epic-29-shared-pinyin-tone-gate/README.md))_ (Related — `Incoming from Epic 29`, ownership boundary)
- **Story 27.3: Learner Track and History** _(link to [`../epic-27-lexical-mastery-spine/story-27-3-learner-track-and-history.md`](../epic-27-lexical-mastery-spine/story-27-3-learner-track-and-history.md))_ (Dependency — the track substrate and the open return-to-`fast_casual` decision)

## Implementation Status

- **Status**: completed — documentation delivered 2026-12-15; no production code touched
- **PR**: #72
- **Merge Date**: 2026-12-15
- **Key Commit**: d4ea6701 — docs(epic-30): add BR, impl pack, design spec and approved decisions
