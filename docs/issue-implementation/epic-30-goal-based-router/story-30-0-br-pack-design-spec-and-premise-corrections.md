---
purpose: "Implementation record for story 30.0 — the Slice 0 BR/implementation pack, the design spec carrying the architect brief, the 12 premise corrections in epic-30.md, and the 12 owner-approved decisions (2026-12-15)"
status: completed
last-verified: 2026-12-15
type: story
---

# Implementation 30-0: Slice 0 — BR Pack, Implementation Spec, Design Spec and Premise Corrections

> **BR Reference:** [`docs/business-requirements/epic-30-goal-based-router/story-30-0-br-pack-design-spec-and-premise-corrections.md`](../../business-requirements/epic-30-goal-based-router/story-30-0-br-pack-design-spec-and-premise-corrections.md)
> **Last Updated:** December 15, 2026
> **Status:** completed — documentation delivered 2026-12-15; no production code touched

## Technical Scope

Slice 0 is documentation and specification only: the Epic 30 BR pack, the mirrored implementation
docs sharing the same file names, the design spec materialised from the architect's plan and design
brief, the 12 premise corrections applied to `docs/planning/epics/epic-30.md`, the
`Incoming from Epic 29 (recorded 2026-12-14)` section, and the 12 product decisions recorded as
owner-decision items — APPROVED 2026-12-15 with the architect's recommended defaults (owner:
"approve with the recommendation"). No production code, test, schema, route or UI is touched.

**Files:**

- `docs/business-requirements/epic-30-goal-based-router/README.md` — **NEW**: epic BR
- `docs/business-requirements/epic-30-goal-based-router/story-30-0-br-pack-design-spec-and-premise-corrections.md`
  through `story-30-8-epic-30-verification-artifact.md` — **NEW**: one BR story file per story
- `docs/issue-implementation/epic-30-goal-based-router/README.md` — **NEW**: epic implementation spec
- `docs/issue-implementation/epic-30-goal-based-router/design-spec.md` — **NEW**: design brief,
  decision matrix, data/API contract, preview contract, component composition, states, a11y,
  Storybook rule, owner-approved decisions (2026-12-15)
- `docs/issue-implementation/epic-30-goal-based-router/story-30-0-…` through
  `story-30-8-epic-30-verification-artifact.md` — **NEW**: paired implementation story files
- `docs/planning/epics/epic-30.md` — update: 12 premise corrections, gated milestones M1/M2,
  `Incoming from Epic 29 (recorded 2026-12-14)`, `last-verified` bump (status stays `ratified`)
- `docs/business-requirements/README.md`, `docs/issue-implementation/README.md` — update: Epic 30 row
- `docs/README.md`, `docs/coverage.md` — generated only if `npm run check:system-map` requires it
  (Epic 30 BR/impl leaves are excluded by generator design —
  `scripts/generate-system-map.mjs` includes only `README.md` and `epic-(24|41)` READMEs in those
  folders)

## Implementation Details

### What the design spec carries

`design-spec.md` materialises the architect's plan and design brief: dependency verdict SLICE (M1
now, M2 blocked); the 12-row premise-correction table; the measured state table; the slice and
milestone roadmap with AC mapping; the design brief (`archetype: wizard`, `mode: focus`,
`measure: wizard` 720px, chrome rail collapsed / top-bar recessed, `provenance: none`, route
`/learn/goal-router` approved Q7); the three questions + conditional syllabus field; the decision
matrix (36 paths: 30 `standard_hsk`, 6 `fast_casual`); the timeline → `weeklyStudyHours` table
(7/5/3/2, approved Q2); the gate-flow and guest semantics; the 18-component composition; the sketch;
states / a11y / Storybook rule; the data and API contract (existing `GET /v1/progression/phase-gate`
verbatim, proposed endpoints clearly labelled); the preview contract (`LoopPreview` seam, honest
`EmptyState`, preview-does-not-commit tests); ownership boundaries; and the 12 owner-approved
decisions (2026-12-15).

### Premise corrections applied to `docs/planning/epics/epic-30.md`

1. Spine `Stepper` → `ProgressBar` + step-position text (wizard archetype §13; no spine `Stepper`
   adoption or re-export); registry components only.
2. "Storybook-first wizard" → shared-component stories only (no page/feature story); surface state
   matrix via RTL integration + a11y.
3. Dependencies: Epic 28 removed as a preview source (`UI: none`); Epics 35/38 own the real preview
   (AC3, M2); Epic 29 is post-gate sequencing (router not guarded; wiring M2 on Story 29-6); Epic 27
   is landed.
4. `## Incoming from Epic 29 (recorded 2026-12-14)` added.
5. HSK naming → modelled `HSK_SYLLABUSES` (`"2025"` default, `"2021-draft"`); HSK 2.0 not modelled;
   Q3 approved 2026-12-15 (option (a)): show/default `"2025"` (HSK 3.0) only, never an unmodelled
   "HSK 2.0" choice.
6. "Changeable later" vs Epic 41's unidirectional bridge recorded as owner decision Q6 (APPROVED
   2026-12-15: re-run allowed either way at record level; Fast Casual → Standard through 41's bridge
   when available; reverse bridge post-v1 EXP-02).
7. `weeklyStudyHours` requires a new additive field + API; `track` must be written via
   `LearnerTrackService.setTrack(userId, track, TRACK_SOURCES.GOAL_ROUTER)` — source-default trap and
   transaction note added to `Incoming from Epic 27`; `GET /v1/progression/phase-gate` returns `track`
   undocumented.
8. AC3 recorded as M2-gated on Epics 35/38 with the preview-does-not-commit definition.
9. UI scope resolved by the design spec (no "resolves at BR against spine").
10. `last-verified` bumped to 2026-12-15; `UI-FIX-01` flagged as an external pack reference not
    present in the repository.
11. Blocks cross-reference gap with `epic-35.md`, `epic-38.md`, `epic-40.md` recorded.
12. Studied-item residual (`epics-25-49.md:308`) carried as a one-line BR-time note (recommended
    not an Epic 30 blocker — a 42-facing definition).

`status: ratified` kept; `last-verified: 2026-12-15`.

### Owner-approved decisions (12, APPROVED 2026-12-15 — owner approved the recommended default)

Owner verbatim: "approve with the recommendation". Decision matrix as proposed (Q1); timeline →
`weeklyStudyHours` 7/5/3/2 (Q2); syllabus option (a) — show/default `"2025"` (HSK 3.0) only, never an
unmodelled "HSK 2.0" choice (Q3); storage option A1 — extend `PhaseGate` with nullable columns
(`weeklyStudyHours`, `syllabusPreference`, `goalObjective`; raw answers optional), `track` written
only via `LearnerTrackService.setTrack(..., TRACK_SOURCES.GOAL_ROUTER)` (Q4); guest option (a) —
session-local, sign-in handoff (Q5); re-run option (a) — router re-run allowed either way at record
level, Fast Casual → Standard routes through Epic 41's bridge when available, reverse bridge post-v1
EXP-02 (Q6); route `/learn/goal-router`, separate settings card deferred (Q7); milestone option (a) —
M1 (30-1…30-5) approved now, M2 (30-6…30-8) blocked (Q8); preview option B1 — loop-owned preview
provider seam, real sample in M2, never a fabricated preview (Q9); ordering option C1 — UX
sequencing only, no router guard (Q10); field naming `goalObjective` (Q11); studied-item residual —
no Epic 30 story blocked, carried as a one-line BR-time note (Q12). Full record: design spec §11; no
open owner-decision marker remains. M1 is unblocked for implementation; M2 remains blocked on Epics
35/38 and Story 29-6 (and 29-3/29-5 → 34 → 31 → Q11).

## Architecture Integration

```
docs/planning/epics/epic-30.md  ──corrected──►  BR pack ──mirrors──►  implementation docs + design spec
                                                     │
                                                     ├─► owner-approved decisions (design spec §11)
                                                     └─► Epic 27 substrate (track), Epic 29 gate, Epics 35/38 loops
```

The pack follows the template set in `docs/templates/` and the phase skills
`.github/skills/phase-business-requirements/SKILL.md` and `.github/skills/workflow/SKILL.md`. The
system map is regenerated (`npm run generate:system-map`), never hand-edited; the generator includes
only the area-index READMEs and the `epic-(24|41)` READMEs in the BR/implementation folders
(`scripts/generate-system-map.mjs`), so the Epic 30 BR/impl leaves and design spec are excluded by
design.

## Technical Challenges & Solutions

**Problem:** the binding epic named spine `Stepper`, "Storybook-first wizard" and "needs 28 (preview
content)", and "HSK 2.0 / 3.0" — all measured false or stale against the tree on 2026-12-15.
**Solution:** applied 12 premise corrections to `epic-30.md` before writing the pack (keeping
`status: ratified`), and recorded the full table in the design spec; the BR pack mirrors the
corrected premises.

**Problem:** Epic 28 is dataset-only (`UI: none`) and the loops (Epics 35/38) are unbuilt, so AC3's
"real sample of both loops" has no content source. **Solution:** AC3 is M2-gated on Epics 35/38
preview providers (B1 provider seam); M1 renders an honest `EmptyState`; the design spec forbids a
fabricated preview.

**Problem:** the re-run semantics ("changeable later") sit in tension with Epic 41's unidirectional
v1 bridge and Story 27-3 BR rule 4. **Solution:** recorded as owner decision Q6 and approved
2026-12-15 (option (a): router re-run allowed either way at record level; Fast Casual → Standard
routes through Epic 41's bridge when available; reverse bridge post-v1 EXP-02) — not resolved
silently.

**Problem:** `LearnerTrackService.setTrack` defaults `source` to `"manual"`, and the service is
exported from `ProgressionModule` rather than the module barrel. **Solution:** annotated the epic's
`Incoming from Epic 27` and the BR pack; Story 30.3 passes `TRACK_SOURCES.GOAL_ROUTER` explicitly and
adds the barrel export/injection micro-task.

### Doc Truth-Check

Verified 2026-12-15 against the tree:

- [x] Endpoints match `ROUTE_PATTERNS` in `packages/shared-constants/src/index.js` (path + verb copied
      verbatim) — existing routes cited verbatim:
      `progressionPhaseGate: "/v1/progression/phase-gate"` (`:19`, GET + PUT),
      `toneGateDrills: "/v1/tone-gate/drills"` (`:36`, GET),
      `toneGateStatus: "/v1/tone-gate/status"` (`:37`, GET). `POST /v1/goal-router/decisions` and
      `GET /v1/goal-router/preview` are labelled **proposed** (not in `ROUTE_PATTERNS`, not
      implemented) — no existing route is invented.
- [x] Feature/module/component names verified against `apps/backend/src/modules/` (**16** modules —
      no `goal-router`; 30-0 baseline, now 17 incl. `goal-router`) and `apps/frontend/src/features/` (**15** features — no goal-router; 30-0 baseline, now 16); the 18
      components named in the design brief all exist in `.github/component-registry.json` (46
      components).
- [x] Data source (static JSON vs Postgres/API) matches the backing service/repository code —
      `PhaseGate.track` is Postgres (`schema.prisma:279`), written only by
      `LearnerTrackRepository.setTrack` (one `prisma.$transaction`,
      `LearnerTrackRepository.ts:65`, transaction `:71`); no preview data source is claimed.
- [x] All relative markdown links resolve — `npm run check:doc-links` result recorded below.
- [x] Last Updated / Last Update date is current (same commit as the edit) — 2026-12-15

## Testing Implementation

Documentation checks only (no code tests — no production code was touched). Results from the
measured runs on 2026-12-15, re-run after the owner-approval update:

| Check                            | Result                                                                                                                                                                                                                                         |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run format:check`           | exit 0 — "All matched files use Prettier code style!" (the new/edited Epic 30 docs were formatted with Prettier first)                                                                                                                         |
| `npm run check:doc-links`        | exit 0 — 728 markdown files scanned; 128 current · 128 baseline · 0 new · 0 stale; 48 files with pre-existing pinned breaks, none new; no Epic 30 entry needed in `.github/doc-links-baseline.json`                                            |
| `npm run check:system-map`       | exit 0 — `System map CHECK PASS — docs/README.md + docs/coverage.md match sources`; no linkage/count-truth findings; no regeneration needed (Epic 30 BR/impl leaves are excluded by generator design)                                          |
| `npm run check:registry-stories` | exit 0 — All 39 shared component(s) PASS the storybook contract (no shared component or story was added; registry measured 46 components)                                                                                                      |
| `npm run check:page-inventory`   | exit 0 — 20 entries (18 conforms, 2 diverges — the pre-existing `/learn` and `/learn/basic` entries); no page-inventory entry was added (no route landed) — 30-0 snapshot; 21 entries, 19 conforms after Story 30-5 added `/learn/goal-router` |

No test result is claimed for unimplemented code. The epic's own tests (36-row matrix, DB
integration, RTL/a11y) are planned in Stories 30.1–30.8.
