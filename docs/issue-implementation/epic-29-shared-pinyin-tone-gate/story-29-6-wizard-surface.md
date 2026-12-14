---
purpose: "Implementation spec for story 29.6 — Storybook-first gate wizard surface (wizard/focus), reference steps, 20 drills, guidance and self-check states"
status: planned
last-verified: 2026-12-14
type: story
---

# Implementation 29-6: Storybook-First Gate Wizard Surface

> **BR Reference:** [`docs/business-requirements/epic-29-shared-pinyin-tone-gate/story-29-6-wizard-surface.md`](../../business-requirements/epic-29-shared-pinyin-tone-gate/story-29-6-wizard-surface.md)
> **Last Updated:** December 14, 2026
> **Status:** planned — M2; blocked until M1 and the Epic 31 UI seam

## Technical Scope

Build the gate surface as a `wizard` archetype, `focus` mode, `wizard` measure (720px) surface with
one task per step, one primary CTA, resumable: initials and finals reference, four tones plus neutral
reference, 20 tone-pair drills, and the result/guidance state. Storybook-first. Components come from
the confirmed list in [design-spec.md](design-spec.md); the drill step reuses Epic 31's
recording/pitch-overlay UI; no component is invented.

Measured 2026-12-14: spine-react 0.10.0 exports `Stepper` (`index.d.ts:1171`) but
`apps/frontend/src/shared/components/index.tsx` does not re-export it; `AudioTransport`, `Waveform`
and `ToneContour` do not exist in spine-react 0.10.0; local `ToneContourCard`, `TonePairDrills` and
`BlueprintStepper` exist under `apps/frontend/src/features/foundations/components/` but are not in
`.github/component-registry.json`. `/learn/foundations` (`FoundationsPage`) is the in-repo wizard
exemplar in `.github/page-inventory.json` (`archetype: wizard`, `measure: wizard`).

**Files:**

- gate feature surface — **NEW** (feature folder and component/route paths fixed at implementation;
  `apps/frontend/src/features/` currently lists 15 features, none for the tone gate)
- `apps/frontend/src/shared/constants/paths.ts` — update: gate route constant (name/path TBD)
- router entry + `.github/page-inventory.json` — update: route row (`archetype: wizard`,
  `mode: focus`, `measure: wizard`) when the route lands
- Storybook stories for the states in the design spec — **NEW**
- shared barrel `apps/frontend/src/shared/components/index.tsx` — update only if the owner/designer
  decision adds spine `Stepper` re-export (TBD)

## Implementation Details

### Steps (planned)

| Step | Task                                                                                                                          | Primary CTA       |
| ---- | ----------------------------------------------------------------------------------------------------------------------------- | ----------------- |
| 1    | Initials and finals reference (read/acknowledge)                                                                              | Continue          |
| 2    | Four tones plus neutral reference                                                                                             | Continue          |
| 3    | 20 tone-pair drills (minimal pairs, resumable sub-sequence)                                                                   | Continue / Submit |
| 4    | Result / guidance: pass → unlocked; below → retry with guidance naming failing pairs; 4th guest attempt → self-check fallback | server-driven     |

### Component composition

Per [design-spec.md §3](design-spec.md): registry/spine components (`PageShell`, `PageStack`,
`PageHeader`, spine `Stepper`, `Box`, `Card`, `Badge`, `Chip`, `RadioGroup`, `Button`, `Icon`,
`ProgressBar`, `Spinner`, `LoadingScreen`, `ErrorScreen`, `EmptyState`) plus Epic 31's
recording/pitch-overlay UI on the drill step. Not available and not invented: `AudioTransport`,
`Waveform`, `ToneContour`. Local `ToneContourCard` / `TonePairDrills` / `BlueprintStepper` are used
only if registered (decision TBD).

### States

The 12 states are enumerated in [design-spec.md §4](design-spec.md): `default`, `hover`,
`focus-visible`, `active`, `selected`, `disabled`, `submitting`, `pass`, `fail`, `empty`, `error`,
`edge`. Each maps to a story.

### A11y

Step change announced through a live region; focus moves to the step heading; position stated in
text; colour never the sole signal; keyboard operable; 320px reflow; one saturated primary per
viewport (design-spec §5).

## Architecture Integration

```
Router (path TBD) → Gate surface (29.6) ──renders──► server state from 29.3/29.4
        │ step 3 records drills via Epic 31 recording/pitch-overlay UI
        │ step 4 renders pass / retry-with-guidance (failing pairs) / self-check (29.5)
        ▼
Gate error contract TONE_GATE_REQUIRED (29.4) routes unpassed study-queue attempts here
```

## Technical Challenges & Solutions

**Problem:** the epic named spine `Stepper`, `AudioTransport`, `Waveform` and `ToneContour`, but only
`Stepper` exists in spine-react 0.10.0 and it is not re-exported through the shared barrel; the other
three are absent. **Solution:** C1 — Epic 29 owns the gate surface and reuses Epic 31's
recording/pitch-overlay UI; the design spec names only confirmed components; the `Stepper` vs
wizard-YAML `stepper: ProgressBar` reconciliation and barrel re-export are designer/owner decisions
(TBD).

**Problem:** local `ToneContourCard`, `TonePairDrills` and `BlueprintStepper` exist in
`features/foundations` but are not in `.github/component-registry.json`. **Solution:** they are not
named in the brief unless registered or replaced by shared primitives (decision TBD).

### Doc Truth-Check

- [x] Endpoints match `ROUTE_PATTERNS` in `packages/shared-constants/src/index.js` (path + verb copied
      verbatim) — no tone-gate endpoint exists there; none is documented as existing
- [x] Feature/module/component names verified against `apps/backend/src/modules/` and
      `apps/frontend/src/features/` (15 features; `foundations` is the only one holding the local
      components named); spine exports verified in
      `apps/frontend/node_modules/@coji831/spine-react/dist/index.d.ts`
- [x] Data source (static JSON vs Postgres/API) matches the backing service/repository code — the
      surface renders server state; drills read via the declared data path (29.1); no client pass
      computation
- [x] All relative markdown links resolve
- [x] Last Updated / Last Update date is current (same commit as the edit) — 2026-12-14

## Testing Implementation

Planned verification (not yet run — blocked until M1 and the Epic 31 UI seam):

| Check                                                        | Result            |
| ------------------------------------------------------------ | ----------------- |
| Storybook stories for the 12 states build                    | not run (blocked) |
| `npm run check:registry-stories`                             | not run (blocked) |
| `npm run check:page-inventory` after the route row lands     | not run (blocked) |
| A11y checks: live region, focus, text position, 320px reflow | not run (blocked) |
| No client-side pass computation                              | not run (blocked) |
