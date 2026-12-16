---
purpose: "Story 30.6 — the preview-both-loops provider seam and real sample: LoopPreview contract, proposed GET /v1/goal-router/preview, Epic 35/38 providers, preview-does-not-commit tests; AC3 — deferred, moved to Epics 35/38 (recorded 2026-12-15)"
status: deferred
last-verified: 2026-12-15
type: story
---

# Story 30.6: Preview-Both-Loops Provider Seam and Real Sample

**Last Updated:** December 15, 2026

## Description

**As a** learner,
**I want** a real, read-only preview of both loops before committing,
**So that** I can see each pacing without the preview writing my track.

## Business Value

Epic 30's AC3 asks that "preview mode renders a real sample of both loops and returns without writing
`track`". No such content source exists today: Epic 28 is dataset-only with `UI: none`
(`docs/planning/epics/epic-28.md:97`) and records no preview; Epics 35/38 (the loop composers) are
unbuilt; no preview/sample/loop endpoint exists in `ROUTE_PATTERNS` (measured 2026-12-15; M1
30-1…30-5 landed the decision API `goalRouterDecisions` and the frontend `useLoopPreviews` seam,
which returns both previews as `null`). Shipping
a static "sample session" inside Epic 30 would duplicate Epics 35/38's composition truth and label an
inference as a real sample — the design brief rejects that (B2) and recommends the loop-owned preview
provider seam (B1), which the owner APPROVED on 2026-12-15 (Q9 — option B1, owner approved the
recommended default).

Under B1, Epics 35/38 each expose a read-only preview provider returning a `LoopPreview`
(`track`, `title`, `summary`, composition bands, `sampleItems`); Epic 30 fetches and renders only.
The proposed endpoint is `GET /v1/goal-router/preview` (not in `ROUTE_PATTERNS`; read-only; returns
`{ standardHsk: LoopPreview | null, fastCasual: LoopPreview | null }`). M1's honest interim state is
an `EmptyState` — never a fabricated sample. This story is **M2, blocked on Epics 35/38 exposing
their preview providers**; the M1 seam/types may be defined without content.

**Ownership note (2026-12-15 re-slice).** The M2 preview clause formerly bundled into Story 30.5 AC9
— real preview content when unblocked — is owned by this story: AC3 ("the preview step renders a
real sample of both loops from the providers; when a provider returns null the step renders the
honest `EmptyState`, never a fabricated sample"). Story 30.5 was marked `completed` 2026-12-15 with
AC9 refined to its verified M1-scope guarantee (no router guard, no `/learn/tone-gate` link), and
cross-links here; see
[Story 30.5](story-30-5-goal-router-wizard-surface.md).

**Deferred — moved to Epics 35/38 (recorded 2026-12-15).** Owner-directed scope transfer so Epic 30
can close on its M1 scope: this story's work is owned by **Epic 35** (the `LoopPreview` provider
contract, the read-only proposed `GET /v1/goal-router/preview` endpoint/wiring, the `standard_hsk`
provider, and the goal-router preview step consuming real providers — replacing the M1
`useLoopPreviews` null seam) and **Epic 38** (the `fast_casual` provider against the same contract).
The moved scope and its AC summary are recorded in `## Incoming from Epic 30 (recorded 2026-12-15)`
in `docs/planning/epics/epic-35.md` and `docs/planning/epics/epic-38.md`. Status is `deferred`; the
ACs below stay unticked and are not owned by Epic 30.

## Acceptance Criteria

> **Deferred — moved to Epics 35/38 (recorded 2026-12-15).** All ACs below are unticked; see the
> Epic 35 and Epic 38 incoming sections for the moved scope and AC summary.

- [ ] Contract types define `LoopPreview` (track, title, summary, composition bands, sample items)
      and Epics 35/38 each expose a read-only preview provider; Epic 30 consumes them without
      computing composition. _Verify: contract tests + review._
- [ ] The proposed `GET /v1/goal-router/preview` (declared in `ROUTE_PATTERNS`
      when implemented) is read-only, returns
      `{ standardHsk: LoopPreview | null, fastCasual: LoopPreview | null }`, and performs no
      mutating Prisma call. _Verify: route test + spy/scan._
- [ ] The preview step renders a real sample of both loops from the providers; when a provider
      returns null the step renders the honest `EmptyState`, never a fabricated sample. _Verify: RTL
      tests for both states._
- [ ] **Preview-does-not-commit:** an integration test calls preview and asserts `PhaseGate.track`
      unchanged and no `LearnerTrackHistory` row; an RTL test exercises preview/back paths and
      asserts no decision POST and no storage write; a commit test asserts exactly one POST and one
      `goal_router` history row. _Verify: tests + artifact evidence (30.8)._
- [ ] AC3 is claimed only when the real providers exist; the story records its blocker (Epics 35/38).
      _Verify: BR/story status + artifact._

## Business Rules

1. **No fabricated preview.** Never synthesize loop composition in Epic 30; provider null → honest
   `EmptyState`.
2. **35/38 own composition truth.** Epic 30 never computes bands or selects sample items.
3. **Preview is read-only.** No POST, no `setTrack`, no local commit; only the confirm CTA writes.
4. **A band-only summary (B3) is not AC3 and was not chosen (Q9 approved 2026-12-15: option B1).**
   If ever revisited, it must be labelled a summary and its bands must come from the shared 35/38
   constants.
5. **M2 remains blocked (Q8 approved 2026-12-15):** this story cannot start until Epics 35/38 expose
   preview providers; M1 (30-1…30-5) landed 2026-12-15, M2 (30-6…30-8) stays blocked.

## Related Issues

- **Epic 30: Goal-Based Router** _(link to [`README.md`](README.md))_ (Parent)
- **Story 30.5: Goal-Router Wizard Surface** _(link to [`story-30-5-goal-router-wizard-surface.md`](story-30-5-goal-router-wizard-surface.md))_ (Predecessor — the preview step seam; its former AC9 M2 preview clause is owned here, re-slice 2026-12-15)
- **Story 30.8: Epic 30 Verification Artifact** _(link to [`story-30-8-epic-30-verification-artifact.md`](story-30-8-epic-30-verification-artifact.md))_ (Consumer — preview-does-not-commit evidence)
- **Implementation 30.6** _(link to [`../../issue-implementation/epic-30-goal-based-router/story-30-6-preview-both-loops-provider-seam.md`](../../issue-implementation/epic-30-goal-based-router/story-30-6-preview-both-loops-provider-seam.md))_ (Mirrored implementation record)
- **Epic 35: Standard HSK Loop** _(link to [`../../planning/epics/epic-35.md`](../../planning/epics/epic-35.md))_ (Dependency — standard_hsk preview provider)
- **Epic 38: Fast Casual Loop** _(link to [`../../planning/epics/epic-38.md`](../../planning/epics/epic-38.md))_ (Dependency — fast_casual preview provider)
- **Epic 28: HSK 1–2 + Top 200 Dataset** _(link to [`../epic-28-hsk-dataset/README.md`](../epic-28-hsk-dataset/README.md))_ (Related — carries no preview content)

## Implementation Status

- **Status**: deferred — moved to Epics 35/38 (recorded 2026-12-15) when Epic 30 closed its M1
  scope. Before the move the story was `planned` (M2; blocked on Epics 35/38 exposing preview
  providers). M1 landed 2026-12-15 (30-0…30-5 completed — 30-2…30-4 DB-verified on the Neon dev
  branch 2026-12-15; 30-5 `completed` after the 2026-12-15 re-slice); the frontend seam
  `useLoopPreviews` exists and returns both previews as `null` (honest `EmptyState`); no preview
  endpoint exists. The former 30-5 AC9 M2 preview clause is carried with this story (AC3) — not
  ticked by Epic 30.
- **PR**: #72
- **Merge Date**: 2026-12-15
- **Key Commit**: no commit on this branch
