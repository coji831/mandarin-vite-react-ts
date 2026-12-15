---
purpose: "Implementation spec for story 30.6 — the preview-both-loops provider seam and real sample: LoopPreview contract, proposed GET /v1/goal-router/preview, Epic 35/38 providers, preview-does-not-commit tests; AC3 — deferred, moved to Epics 35/38 (recorded 2026-12-15)"
status: deferred
last-verified: 2026-12-15
type: story
---

# Implementation 30-6: Preview-Both-Loops Provider Seam and Real Sample

> **BR Reference:** [`docs/business-requirements/epic-30-goal-based-router/story-30-6-preview-both-loops-provider-seam.md`](../../business-requirements/epic-30-goal-based-router/story-30-6-preview-both-loops-provider-seam.md)
> **Last Updated:** December 15, 2026
> **Status:** deferred — moved to Epics 35/38 (recorded 2026-12-15) when Epic 30 closed its M1
> scope; previously `planned` (M2; blocked on Epics 35/38 exposing preview providers). Q9 approved
> 2026-12-15 (option B1 — loop-owned preview provider seam, real sample in M2, never a fabricated
> preview); M2 remained blocked (Q8). Carries the M2 real-preview clause formerly bundled in Story
> 30.5 AC9 (re-slice 2026-12-15; AC3) — no AC ticked by Epic 30. Moved scope recorded in
> `## Incoming from Epic 30 (recorded 2026-12-15)` in `docs/planning/epics/epic-35.md` (contract,
> endpoint/wiring, `standard_hsk` provider, preview step) and `epic-38.md` (`fast_casual` provider).

## Technical Scope

The preview-both-loops contract and endpoint: `LoopPreview` types, a proposed read-only
`GET /v1/goal-router/preview` returning `{ standardHsk: LoopPreview | null, fastCasual: LoopPreview
| null }`, consumption of the Epics 35/38 preview providers, the real-sample render in the wizard's
preview step, and the preview-does-not-commit tests (AC3). Epic 30 never computes composition; M1's
provider seam composes to an honest `EmptyState` when a provider returns null.

**Ownership note (2026-12-15 re-slice):** the M2 real-preview clause formerly bundled into Story 30.5
AC9 is owned by this story (AC3 — the preview step renders a real sample of both loops from the
providers; a null provider renders the honest `EmptyState`). Story 30.5 is `completed` 2026-12-15
with AC9 refined to its verified M1-scope guarantee (no guard, no `/learn/tone-gate` link); see the
BR [`story-30-5-goal-router-wizard-surface.md`](../../business-requirements/epic-30-goal-based-router/story-30-5-goal-router-wizard-surface.md).
**Deferred — moved to Epics 35/38 (recorded 2026-12-15):** owner-directed scope transfer so Epic 30
can close on its M1 scope; no AC is ticked by Epic 30.

Measured 2026-12-15: no preview/sample/loop endpoint exists in `ROUTE_PATTERNS`; Epic 28 is
dataset-only (`UI: none`, `docs/planning/epics/epic-28.md:97`) and records no preview; Epics 35/38 are
unbuilt; `apps/backend/src/modules/` has **17** modules — including `goal-router` (decision endpoint
only, no preview route); `apps/frontend/src/features/` has **16** features — including `goal-router`
whose M1 `useLoopPreviews` seam returns both previews as `null` (honest `EmptyState`).

**Files:**

- `packages/shared-types/src/index.ts` — update: `LoopPreview` types (contract; may co-locate with
  the provider seam types)
- `apps/backend/src/modules/goal-router/` preview endpoint (controller/service) — **NEW/update**:
  proposed `GET /v1/goal-router/preview` (read-only; delegates to the providers)
- `packages/shared-constants/src/index.js` — update: route key once the endpoint name is set at
  implementation
- `apps/backend/src/shared/docs/openapi.yaml` — update: document the preview endpoint
- `apps/frontend/src/features/goal-router/hooks/useLoopPreviews.ts` — update: replace the M1 null
  seam with the real provider fetch; preview step renders the real sample / honest `EmptyState`.
  _(Ownership note 2026-12-15 re-slice: this is the real-preview clause formerly bundled in Story
  30.5 AC9; it is owned here — AC3 — and cross-links [Story 30.5](story-30-5-goal-router-wizard-surface.md).)_
- `apps/frontend/src/features/goal-router/components/GoalRouterPreviewStep.tsx` — update: render the
  real sample when a provider returns content, honest `EmptyState` when null
- integration + RTL tests (preview-does-not-commit, commit-once) — **NEW/update**

## Implementation Details

### `LoopPreview` contract (proposed)

```
LoopPreview {
  track: "standard_hsk" | "fast_casual"
  title: string
  summary: string
  composition: { audioSpeaking: [number, number], reading: [number, number], writing: [number, number] }
  sampleItems: Array<{ id, kind: "word" | "chunk" | "phrase", text, pinyin?, gloss?, audioRef? }>
}
Provider: Epic 35 (standard_hsk) and Epic 38 (fast_casual) each expose a read-only preview provider
Epic 30 endpoint (proposed): GET /v1/goal-router/preview
  -> { standardHsk: LoopPreview | null, fastCasual: LoopPreview | null }
```

### Preview-does-not-commit tests (AC3)

1. Integration: call preview, then assert `PhaseGate.track` unchanged and no `LearnerTrackHistory`
   row.
2. RTL: exercise all preview/back paths; assert no decision POST and no storage write.
3. Commit: assert exactly one POST and one `goal_router` history row.
4. Read-only scan/spy: the preview endpoint performs no mutating Prisma call.

## Architecture Integration

```
Epics 35/38 preview providers (unbuilt) ──► Epic 30 proposed GET /v1/goal-router/preview (read-only)
        └──► preview step in GoalRouterWizard (30.5) via useLoopPreviews seam — Box/Card/Tabs/Badge composite; no new component
                └──► confirm CTA (only commit path) → POST /v1/goal-router/decisions (30.3, implemented)
```

## Technical Challenges & Solutions

**None yet** — this is a planned story. Known constraint: no fabricated preview sample; provider null
→ honest `EmptyState`; composition truth stays in Epics 35/38.

### Doc Truth-Check

- [x] Endpoints match `ROUTE_PATTERNS` in `packages/shared-constants/src/index.js` (path + verb copied
      verbatim) — verified 2026-12-15: `GET /v1/goal-router/preview` is **proposed** (not in
      `ROUTE_PATTERNS`, not implemented); no preview route exists; `goalRouterDecisions`
      (`"/v1/goal-router/decisions"`, `:38`, POST) is implemented (M1, 30-3)
- [x] Feature/module/component names verified against `apps/backend/src/modules/` (**17** modules,
      including `goal-router` — decision only) and `apps/frontend/src/features/` (**16** features,
      including `goal-router`)
- [x] Data source (static JSON vs Postgres/API) matches the backing service/repository code — no
      preview data source exists; the preview will be provider-backed, never a static sample
- [x] All relative markdown links resolve
- [x] Last Updated / Last Update date is current (same commit as the edit) — 2026-12-15

## Testing Implementation

Planned verification (M2 not run — story is `deferred`, moved to Epics 35/38 2026-12-15):

| Check                                                         | Result                                                                                             |
| ------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Provider contract tests (`LoopPreview`)                       | not run (blocked)                                                                                  |
| Preview endpoint read-only (no mutating Prisma call)          | not run (blocked)                                                                                  |
| Preview-does-not-commit integration + RTL + commit-once tests | M1 RTL no-write/no-POST path passes (30-5); real-preview integration + commit-once DB test pending |
| Honest `EmptyState` when a provider returns null              | pass in M1 (30-5 RTL: `useLoopPreviews` both null → honest `EmptyState`)                           |
