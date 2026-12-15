---
purpose: "Implementation spec for story 29.6 — gate wizard surface (wizard/focus), reference steps, 20 drills, guidance and self-check states; shared-component stories only, surface states via RTL integration + a11y"
status: planned
last-verified: 2026-12-15
type: story
---

# Implementation 29-6: Gate Wizard Surface

> **BR Reference:** [`docs/business-requirements/epic-29-shared-pinyin-tone-gate/story-29-6-wizard-surface.md`](../../business-requirements/epic-29-shared-pinyin-tone-gate/story-29-6-wizard-surface.md)
> **Last Updated:** December 15, 2026
> **Status:** planned — M2; blocked until M1 and the Epic 31 UI seam; ACs added 2026-12-15 for the moved Epic 30 Story 30.7 clauses (gate/router links, router-side edit noted, no guard); Epic 31 registered recording/pitch-overlay component obligation recorded in `epic-31.md` `## Incoming from Epic 29 (recorded 2026-12-15)`

## Technical Scope

Build the gate surface at route `/learn/tone-gate` as a `wizard` archetype, `focus` mode, `wizard`
measure (720px) surface with one task per step, one primary CTA, resumable: initials and finals
reference, four tones plus neutral reference, 20 tone-pair drills, and the result/guidance state.
Shared-component stories are the contract for the registry closed state sets; the gate surface states
are covered by RTL integration + a11y tests (no page/feature story). Components come from the 14
confirmed registry components in [design-spec.md](design-spec.md); step position uses `ProgressBar` +
step-position text (`PageHeader` eyebrow "Step N of 4" + live region), not spine `Stepper`; no local
component registration; the drill step reuses Epic 31's recording/pitch-overlay UI via a provider slot;
no component is invented (design gate, owner-approved 2026-12-14).

**Cross-reference — moved from Epic 30 Story 30.7 (recorded 2026-12-15).** Epic 30 closed its M1
scope and moved Story 30.7 (post-gate flow wiring) to Epic 29: the gate surface links to
`/learn/goal-router` when `track` is null, and the router links back to `/learn/tone-gate` when the
gate is unpassed (Epic 30's router is not guarded — owner-approved Q10 option C1, 2026-12-15: UX
sequencing only). Story 29.6 stays `planned`; no 29.6 AC is ticked.

Measured 2026-12-14: spine-react 0.10.0 exports `Stepper` (`index.d.ts:1171`) but
`apps/frontend/src/shared/components/index.tsx` does not re-export it; `AudioTransport`, `Waveform`
and `ToneContour` do not exist in spine-react 0.10.0; local `ToneContourCard`, `TonePairDrills` and
`BlueprintStepper` exist under `apps/frontend/src/features/foundations/components/` but are not in
`.github/component-registry.json`. `/learn/foundations` (`FoundationsPage`) is the in-repo wizard
exemplar in `.github/page-inventory.json` (`archetype: wizard`, `measure: wizard`). Backend state for
the surface landed in 29-1/29-2/29-4 (`apps/backend/src/modules/` now has 17 modules including
`tone-gate` and `goal-router`; `apps/frontend/src/features/` has 16 features including `goal-router`,
none for the tone gate — refreshed 2026-12-15; 16 modules / 15 features at the 2026-12-14 measurement).

**Files:**

- gate feature surface — **NEW** (feature folder and component names fixed at implementation;
  `apps/frontend/src/features/` currently lists 16 features including `goal-router`, none for the tone gate)
- `apps/frontend/src/shared/constants/paths.ts` — update: add `learn_tone_gate = learn_page +
"/tone-gate"` (route `/learn/tone-gate`; Epic 30 links to it)
- router entry + `.github/page-inventory.json` — update: route row (`route: "/learn/tone-gate"`,
  `archetype: wizard`, `mode: focus`, `measure: wizard`) when the route lands
- shared-component stories — **no new shared component** (the 14 registry components already pass
  `check:registry-stories`; no page/feature story, no registry state additions)
- shared barrel `apps/frontend/src/shared/components/index.tsx` — **no change** (no spine `Stepper`
  re-export; design gate 2026-12-14)

## Implementation Details

### Steps (planned)

| Step | Task                                                                                                                          | Primary CTA       |
| ---- | ----------------------------------------------------------------------------------------------------------------------------- | ----------------- |
| 1    | Initials and finals reference (read/acknowledge)                                                                              | Continue          |
| 2    | Four tones plus neutral reference                                                                                             | Continue          |
| 3    | 20 tone-pair drills (minimal pairs, resumable sub-sequence)                                                                   | Continue / Submit |
| 4    | Result / guidance: pass → unlocked; below → retry with guidance naming failing pairs; 4th guest attempt → self-check fallback | server-driven     |

### Component composition

Per [design-spec.md §3](design-spec.md) and the Phase 2 design gate (owner-approved 2026-12-14): the
14 registry components — `PageShell`, `PageHeader`, `PageStack`, `ProgressBar` (step position +
drill sub-progress), `Box`, `Card`, `Badge`, `Chip`, `Button`, `Icon`, `Spinner`, `LoadingScreen`,
`ErrorScreen`, `EmptyState` — plus Epic 31's recording/pitch-overlay UI via a provider slot on the
drill step. No spine `Stepper` (step position is `ProgressBar` + step-position text in `PageHeader`
eyebrow and live region); `RadioGroup` is not used (no step presents a choice). Not available and not
invented: `AudioTransport`, `Waveform`, `ToneContour`. Local `ToneContourCard` / `TonePairDrills` /
`BlueprintStepper` are **not** registered or used (no local component registration).

### States

The two state sets live in [design-spec.md §4](design-spec.md) and the Phase 2 design gate section:
**component state lists** (registry closed sets — shared-component stories are the contract) and the
**surface state matrix** (12 states: `default`, `hover`, `focus-visible`, `active`, `selected`,
`disabled`, `submitting`, `pass`, `fail`, `empty`, `error`, `edge`) — covered by RTL integration +
a11y tests, no page/feature story and no registry state additions.

### A11y

Step change announced through a live region; focus moves to the step heading; position stated in
text; colour never the sole signal; keyboard operable; 320px reflow; one saturated primary per
viewport (design-spec §5).

## Architecture Integration

```
Router (/learn/tone-gate) → Gate surface (29.6) ──renders──► server state from 29.3/29.4
        │ reads 20 drills via GET /v1/tone-gate/drills (29-1), status via GET /v1/tone-gate/status (29-4)
        │ step 3 records drills via Epic 31 recording/pitch-overlay UI (provider slot)
        │ step 4 renders pass / retry-with-guidance (failing pairs) / self-check (29.5)
        ▼
Gate error contract TONE_GATE_REQUIRED (29.4) routes unpassed study-queue attempts here
```

## Technical Challenges & Solutions

**Problem:** the epic named spine `Stepper`, `AudioTransport`, `Waveform` and `ToneContour`, but only
`Stepper` exists in spine-react 0.10.0 and it is not re-exported through the shared barrel; the other
three are absent. **Solution (design gate, owner-approved 2026-12-14):** `ProgressBar` + step-position
text (`PageHeader` eyebrow "Step N of 4" + live region) per the wizard YAML §13; no spine `Stepper`
adoption or re-export; Epic 29 owns the gate surface and reuses Epic 31's recording/pitch-overlay UI
via a provider slot (Epic 31 must land a registered component — registry row + story + closed state
set — before step 3 can be built).

**Problem:** local `ToneContourCard`, `TonePairDrills` and `BlueprintStepper` exist in
`features/foundations` but are not in `.github/component-registry.json`. **Solution (design gate):**
no local component registration; compose the 14 registry components only.

**Problem:** "Storybook-first / stories for the 12 surface states" contradicts the repo rule
(`storybook-production-alignment` forbids page/feature stories; `ALLOWED_STATES` lacks the surface
states). **Solution (design gate):** shared-component stories are the contract for the registry closed
state sets; the gate surface gets no page/feature story; the 12 surface states are covered by RTL
integration + a11y tests; no registry state additions.

### Doc Truth-Check

- [x] Endpoints match `ROUTE_PATTERNS` in `packages/shared-constants/src/index.js` (path + verb copied
      verbatim) — verified 2026-12-14: `toneGateDrills: "/v1/tone-gate/drills"` (`:36`, GET, public) and
      `toneGateStatus: "/v1/tone-gate/status"` (`:37`, GET, `OptionalAuthGuard`) exist and are consumed
      by this surface; `toneGateAttempts` is **not** in `ROUTE_PATTERNS` (29-3 decision only); the
      route `/learn/tone-gate` is an owner decision, not yet in paths.ts; no page/feature story exists
- [x] Feature/module/component names verified against `apps/backend/src/modules/` (17 modules including
      `tone-gate` and `goal-router` — refreshed 2026-12-15; 16 at the 2026-12-14 verification) and
      `apps/frontend/src/features/` (16 features; `foundations` is the only one holding
      the local components named); spine exports verified in
      `apps/frontend/node_modules/@coji831/spine-react/dist/index.d.ts`
- [x] Data source (static JSON vs Postgres/API) matches the backing service/repository code — the
      surface renders server state; drills read via Postgres `ToneGateDrill` → `GET /v1/tone-gate/drills`
      (29-1); status via `GET /v1/tone-gate/status` (29-4); no client pass computation
- [x] All relative markdown links resolve
- [x] Last Updated / Last Update date is current (same commit as the edit) — 2026-12-15

## Testing Implementation

Planned verification (not yet run — blocked until M1 and the Epic 31 UI seam):

| Check                                                                  | Result                                                              |
| ---------------------------------------------------------------------- | ------------------------------------------------------------------- |
| `npm run check:registry-stories` stays green (no new shared component) | not run (blocked) — no new shared component; 14 registry components |
| RTL integration + a11y checks cover the 12 surface states              | not run (blocked)                                                   |
| `npm run check:page-inventory` after the route row lands               | not run (blocked)                                                   |
| A11y checks: live region, focus, text position, 320px reflow           | not run (blocked)                                                   |
| No client-side pass computation                                        | not run (blocked)                                                   |
