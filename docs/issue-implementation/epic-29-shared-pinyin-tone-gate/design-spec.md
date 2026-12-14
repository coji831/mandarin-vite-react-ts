---
purpose: "Epic 29 design spec — dependency verdict, premise corrections, slice/milestone roadmap, and the gate wizard design brief with confirmed component composition"
status: planned
last-verified: 2026-12-14
type: implementation
audience: agents
---

# Epic 29 design spec: Shared Pinyin & Tone Gate

> **Source:** BM-3 ([`business-model.md:147`](../../business/business-model.md)) + Epic 29 ACs 1–5
> ([`epic-29.md`](../../planning/epics/epic-29.md)) + investigator findings measured 2026-12-14.
> **BR Reference:** [`docs/business-requirements/epic-29-shared-pinyin-tone-gate/README.md`](../../business-requirements/epic-29-shared-pinyin-tone-gate/README.md)
> **Status:** planned — Slice 0 specification only (2026-12-14). No implementation may start until
> **34 → 31 → Q11** are green.

---

## Dependency verdict — WAIT

Epic 29's own boundary: "No pass/fail stub may ship — a gate that measures nothing is worse than no
gate", and BM-3's consequence column: "A gate that measures nothing is worse than no gate — it ships
with the ASR tone-pair scorer, not before". The scorer is **Epic 31** (hybrid F0 + ASR scoring seam,
product-gated on the **Q11** validation pass; it needs **Epic 34**'s quota substrate). The chain is:

```
Epic 34 (quota counters, AICallLog, circuit breaker)
   → Epic 31 (tone-pair scoring seam) + Q11 validation pass
       → Epic 29 (this epic: gate engine and surface)
           → Epics 30, 35, 38 (router runs after the gate; loops open after the gate)
```

Epic 29 **cannot implement or close** until 34 → 31 → Q11 are green. Only **Slice 0** (Story 29.0:
this BR pack, mirrored implementation docs, design spec and BM-3 doc test) proceeds now. Every story
status is `planned`.

## Premise corrections (applied to `docs/planning/epics/epic-29.md` on 2026-12-14)

| Epic text before                                                                                            | Problem                                                                                                 | Resolution applied                                                                                                             |
| ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `:22` "if 36 is not ready this epic waits"                                                                  | 36 is the Writing Practice Surface, not the scorer                                                      | → **31** (the scorer)                                                                                                          |
| `:41` AC2 "With 36 unavailable"                                                                             | same                                                                                                    | → **31**                                                                                                                       |
| `:52` "Blocks: 35 and 38"                                                                                   | narrower than the roadmap and the dependent epics                                                       | → **30, 35, 38 direct**; **36, 37, 39 transitive** (36/39 via 35; 37 via 30)                                                   |
| Roadmap "two gated milestones" (`epics-25-49.md:70`)                                                        | absent from the epic file                                                                               | → **M1 Gate engine** + **M2 Gate surface** added (slices below)                                                                |
| AC5 "BM-3 in `business-model.md` in the same commit"                                                        | BM-3 is already LOCKED (owner-approved 2026-12-12) at `business-model.md:147`                           | → AC5 is a **doc test** asserting the gate wording matches locked BM-3 (`:147` is canonical; `:20`/`:258` are change-log rows) |
| "Dependencies: needs 28 (tone-pair and glue-word data)"                                                     | Epic 28's completed scope never built the 20-item minimal-pair set; `TonePair` holds 6 sandhi rows only | → **Epic 29 owns the 20-item minimal-pair dataset** (Story 29.1); dependency is 34 → 31 → Q11; BM-3 already locked             |
| "Needs spine's `Stepper`, `AudioTransport`, `Waveform` and `ToneContour`; see the spine topic's gap Tier 1" | The spine topic doc does not exist; the named components are not confirmed                              | → superseded by the **confirmed component list** below (C1)                                                                    |

`last-verified` in `epic-29.md` was bumped to 2026-12-14; status stays `ratified`.

## Measured baseline (2026-12-14)

| Fact                                                        | Measured state                                                                                                                                                                             | Evidence                                                          |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------- |
| Tone-gate code / schema / route / guard / threshold / quota | **None.** `tone_gate_passed` / `toneGatePassed` appears only in planning and business docs                                                                                                 | repo-wide grep                                                    |
| Prisma learner record                                       | `PhaseGate` (`schema.prisma:253-275`): `userId @unique`, `track String?`, phase fields — **no tone-gate field**                                                                            | `apps/backend/prisma/schema.prisma`                               |
| Shared `PhaseGate` type                                     | `packages/shared-types/src/index.ts:13-35` — **no `track`, no `toneGatePassed`**                                                                                                           | `packages/shared-types/src/index.ts`                              |
| `GATE_THRESHOLDS`                                           | 6 phase-gate constants, **no tone-gate key**                                                                                                                                               | `apps/backend/src/config/gate-thresholds.ts`                      |
| Backend modules                                             | 15: audio, auth, characters, chengyu, foundations, grammar, health, mnemonics, phonetic-clusters, progression, quiz, radicals, readers, review, words — **no scoring/quota/study module**  | `apps/backend/src/modules/` listing                               |
| Frontend features                                           | 15: auth, character-hub, chengyu, dashboard, foundations, grammar, lexical-hub, library, phonetic-clusters, progress, quiz, radicals, readers, review, word-hub                            | `apps/frontend/src/features/` listing                             |
| `ROUTE_PATTERNS`                                            | **No** tone-gate, scoring, ASR or study endpoint                                                                                                                                           | `packages/shared-constants/src/index.js`                          |
| Tone-pair data                                              | `TonePair` holds **6** sandhi reference rows (`pair-1`…`pair-6`), no drill/score/audio fields                                                                                              | `schema.prisma:177-187`; `content/seed/phase2/tone-pairs.json`    |
| 20-item minimal-pair drill dataset                          | **Absent**                                                                                                                                                                                 | `content/seed/phase2/`; grep                                      |
| `/study`-equivalent queue route                             | **Absent** (frontend route constants list `learn/*`, `practices/*` only; no `study` constant; no backend route)                                                                            | `apps/frontend/src/shared/constants/paths.ts`; `ROUTE_PATTERNS`   |
| Backend guards                                              | Auth-only (`AuthGuard`, `OptionalAuthGuard`, `RequireAuthGuard` + shared helpers in `auth-guard.shared.ts`); no phase/track/tone-gate guard                                                | `apps/backend/src/nest/guards/`                                   |
| Guest identity                                              | Request-shape only; no guest row; `createGuestPhaseGate()` sentinel `id: "guest-unlocked"`, `isGuest: true`                                                                                | `packages/shared-constants/src/index.js`                          |
| 3+3 quota code                                              | **Absent**; no quota counter, `AICallLog` or circuit breaker (Epic 34 owns)                                                                                                                | `apps/backend/prisma/schema.prisma`; grep                         |
| Spine components                                            | spine-react 0.10.0 exports `Stepper` at `index.d.ts:1171`; **not** re-exported via `apps/frontend/src/shared/components/index.tsx`; `AudioTransport`, `Waveform`, `ToneContour` **absent** | `apps/frontend/node_modules/@coji831/spine-react/dist/index.d.ts` |
| Local foundations components                                | `ToneContourCard`, `TonePairDrills`, `BlueprintStepper` exist under `apps/frontend/src/features/foundations/components/`; **not** in `.github/component-registry.json`                     | file listing; registry grep                                       |
| BM-3                                                        | LOCKED, owner-approved 2026-12-12, at `business-model.md:147` (change log `:20`, `:258`; summary `:182`)                                                                                   | `docs/business/business-model.md`                                 |

## Slice and milestone roadmap

**Slice 0 — PROCEED NOW (docs/spec only; no code, no migration, no route):**

- **29.0** — BR pack + story docs + this design spec + the BM-3 doc test (Vitest asserting the gate
  wording matches `business-model.md:147`). Owner decisions captured as TBD.

**Slice 1 — M1 Gate engine (blocked on 34 → 31 → Q11):**

- **29.1** — 20-item minimal-pair drill dataset (`content/seed/phase2/` + seed model for drill items,
  no scoring fields; the 6 sandhi `TonePair` rows stay untouched).
- **29.2** — `toneGatePassed` / `toneGatePassedAt` on `PhaseGate` migration;
  `GATE_THRESHOLDS.TONE_GATE_*`; shared `PhaseGate` type alignment (add `track`, `toneGatePassed`).
- **29.3** — gate scoring orchestrator over Epic 31's tone-pair seam — pass computation, per-pair
  verdict, **guidance names failing pairs**; test asserts **no fallback scoring path** (AC2).
- **29.4** — `RequireToneGateGuard` + `TONE_GATE_REQUIRED` error contract; guest signed-token
  issue/verify; contract for Epics 35/38 to apply the guard to study-queue routes only (browse,
  freeform and retry stay open).
- **29.5** — guest attempt budget: ≤3 scored attempts inside Epic 31's 3+3 quota; **4th attempt →
  self-check fallback** (no scoring call, no vendor cost, still passable). Registered failure path =
  `retry with guidance`.

**Slice 2 — M2 Gate surface + verification (after M1):**

- **29.6** — Storybook-first wizard surface (`wizard` archetype, `focus` mode, `wizard` measure) —
  reference steps + 20 drills + guidance/self-check states; registered in `.github/page-inventory.json`
  when the route lands.
- **29.7** — verification artifact — gate-open/closed matrix (AC1 both halves), guest quota evidence
  (AC3/AC4), BM-3 doc assertion, no-fallback test evidence.

```
29.0 (docs/spec)
  └─► [34 → 31 → Q11 green]
        29.1 ─► 29.2 ─► 29.3 ─► 29.4 ─► 29.5 ─► 29.6 ─► 29.7
```

**Risk areas:** cross-epic guard application in Epics 35/38 (AC1's queue half cannot close until a
queue route exists — record as a cross-epic contract); guest token security; Epic 31's UI component
seam.

---

## Design Brief (Product → UIUX Designer handoff)

```
Source: BM-3 (business-model.md:147) + epic-29 ACs 1–5 + investigator findings
archetype: wizard
mode: focus
measure: wizard (720px)
chrome: rail collapsed (icon rail), top-bar recessed with step position, fixed shell, one step visible, inner scroll
provenance: none (in-repo exemplars only — no External Borrowing Protocol entry)
```

**Provenance note:** No external borrow. In-repo exemplars: the existing conforming `/learn/foundations`
wizard (`FoundationsPage`, `wizard`/focus in `.github/page-inventory.json`), the `ReviewView`
completion slot, and the reference patterns in `features/foundations` (`ToneContourCard`,
`TonePairDrills`, `BlueprintStepper`). Any external pattern (e.g., speaking-practice apps) must pass
the External Borrowing Protocol and be recorded here.

### 1. Surfaces & flow

One gate surface, resumable, one task per step, one primary CTA:

1. **Initials and finals** reference (read/acknowledge)
2. **Four tones plus neutral** reference
3. **20 tone-pair drills** (minimal pairs) — resumable sub-sequence within this step
4. **Result / guidance**: pass → unlocked; below threshold → **retry with guidance naming the failing
   tone pairs**; 4th guest attempt → **self-check fallback** (review the tone pairs, no dead end)

**Ownership boundary:** Epic 29 = the gate surface (S-02). Epic 30 = goal router (S-01) — a separate
wizard, no track questions here. Epic 31 owns the recording/pitch-overlay UI reused in the drill step.

```mermaid
flowchart LR
  A[Initials & finals] --> B[Four tones + neutral]
  B --> C[20 tone-pair drills<br/>resumable]
  C --> D{Scored by 31}
  D -->|pass threshold| E[Gate open → track queues]
  D -->|below threshold| F[Retry with guidance<br/>names failing pairs]
  F --> C
  C -->|guest 4th attempt| G[Self-check fallback<br/>no scoring call]
  G --> E
```

### 2. Sketch (archetype anatomy)

```
┌ top bar (recessed): step position text + [Stepper] ───────┐
│ rail (collapsed icon)                                      │
│  PageShell(measure=wizard) → PageStack                      │
│  ┌ stepper: Stepper (spine) / position in words ─────────┐ │
│  │  step: Box variant="dark"                              │ │
│  │   • reference (reading) OR                             │ │
│  │   • drill card (audio prompt + record control +        │ │
│  │     minimal-pair contrast)                             │ │
│  │   controls slot:                                      │ │
│  │   [Back ghost]           [Continue / Submit primary]  │ │
│  └───────────────────────────────────────────────────────┘ │
└────────────────────────────────────────────────────────────┘
States: loading, error (step validation), disabled (step incomplete), edge (last step)
A11y: step change announced (live region), focus to step heading; position stated in text not only a bar
```

_Stepper granularity for the 20 drills (high-level 4 steps with sub-progress vs one step per drill) and
the `wizard` YAML `stepper: ProgressBar` vs spine `Stepper` reconciliation are designer decisions._

### 3. Component composition (all confirmed)

| Role                           | Component                                             | Source                                                                                               |
| ------------------------------ | ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Page measure/shell             | `PageShell`                                           | registry (`shared/components`)                                                                       |
| Vertical rhythm                | `PageStack`                                           | registry                                                                                             |
| Page heading                   | `PageHeader`                                          | registry                                                                                             |
| Step indicator                 | `Stepper`                                             | **spine** `spine://components/Stepper` (exists in 0.10.0, not yet re-exported via the shared barrel) |
| Step body / containers         | `Box` (variants per wizard map)                       | registry                                                                                             |
| Reference cards                | `Card`                                                | registry                                                                                             |
| Metadata / rule labels         | `Badge` / `Chip`                                      | registry                                                                                             |
| Choice (if any in step)        | `RadioGroup`                                          | registry                                                                                             |
| Primary/secondary CTA          | `Button variant="primary"` / `Button variant="ghost"` | registry                                                                                             |
| Icons (play, mic)              | `Icon`                                                | registry                                                                                             |
| Drill progress (sub-sequence)  | `ProgressBar`                                         | registry                                                                                             |
| Loading / error surface        | `Spinner` / `LoadingScreen` / `ErrorScreen`           | registry                                                                                             |
| Empty (no drills / self-check) | `EmptyState`                                          | registry                                                                                             |

**Not available — must NOT be invented in this brief:**

- `AudioTransport`, `Waveform`, `ToneContour` — **absent from spine-react 0.10.0 and not in the
  registry**. The recording/playback/pitch-overlay UI is **Epic 31's** ("record/playback + pitch
  overlay"); Epic 29's drill step reuses 31's components. Reference-step audio uses the existing audio
  service behind a spine `Button`/`Icon`. Promoting these to spine is an out-of-scope spine change.
- `ToneContourCard`, `TonePairDrills`, `BlueprintStepper` — exist in `apps/frontend/src/features/foundations/components/`
  but are **not in `.github/component-registry.json`**. Either register them (registry entry + story +
  states) or compose from shared primitives; do not name them in a brief until confirmed.

**Page inventory:** register the gate route as `archetype: wizard`, `mode: focus`, `measure: wizard`
when the route lands (Story 29.6). Route path is an open owner decision (TBD).

### 4. States (gate surface)

| #   | State           | Meaning for the gate surface                                                      |
| --- | --------------- | --------------------------------------------------------------------------------- |
| 1   | `default`       | Step displayed, nothing submitted yet                                             |
| 2   | `hover`         | Pointer over a control (colour only)                                              |
| 3   | `focus-visible` | Keyboard focus ring; focus order = visual order                                   |
| 4   | `active`        | Control pressed                                                                   |
| 5   | `selected`      | Reference acknowledged / drill choice made                                        |
| 6   | `disabled`      | Step incomplete or control locked while a submit is in flight                     |
| 7   | `submitting`    | Scored attempt in flight; double-submit guarded                                   |
| 8   | `pass`          | Gate passed → unlocked (`Box variant="pass"`, text + icon, never colour alone)    |
| 9   | `fail`          | Below threshold → `retry with guidance` naming the failing tone pairs             |
| 10  | `empty`         | No drills available / self-check fallback (`EmptyState`, no dead end)             |
| 11  | `error`         | Scorer unavailable or submit failure → error surface + retry; **never a pass**    |
| 12  | `edge`          | 320px reflow, microphone permission denied, autoplay blocked, resumable mid-drill |

### 5. A11y checklist (WCAG 2.2 AA)

- **Step change is announced.** Persistent visually hidden `role="status"` / `aria-live="polite"` /
  `aria-atomic="true"` region; focus moves to the step heading on change.
- **Position is stated in text**, not only in a progress bar.
- **Colour is never the only signal** — pass/fail use text + icon + variant.
- **Keyboard operable** — every step reachable by Tab; no pointer-only path.
- **Touch targets sized**; **320px reflow** with no horizontal scroll.
- **One saturated primary fill per viewport** — the step's primary CTA is the only primary fill.
- **No client-side pass computation** — the surface renders server state only.

### 6. Security & enforcement notes

- `toneGatePassed` is written only by the server-side orchestrator on the learner record (`PhaseGate`).
- Guests receive a server-signed, HttpOnly, short-TTL gate token on pass; the guard validates
  signature and TTL. No client boolean grants the pass. TTL/persistence: owner decision (TBD).
- The lock is narrow: `RequireToneGateGuard` is applied to track-specific study queues only; browsing,
  reading, freeform practice and gate retry stay open.
- Unavailable scorer → error, never pass (AC2).

### 7. Open owner decisions (TBD — no invented values)

1. **Threshold value** — the pass rule recorded in `GATE_THRESHOLDS` (must be set before M1).
2. **`3+3` sub-budget semantics** for the gate — its own 3-attempt cap vs a sub-budget of Epic 31's 6
   daily scoring calls.
3. **Guest gate token TTL/persistence** — session vs day; short-TTL HttpOnly with server signature is
   the recommendation.
4. **Route path + position** — the gate route constant and whether the gate precedes the router
   (roadmap 29 → 30) or is a step inside Epic 30's wizard (roadmap note "29 is its pronunciation
   step"). Recommendation: Epic 29 owns its own route; Epic 30 links to it.
5. **20-drill dataset ownership sign-off** — Epic 29 owns it (recommended); content source/authoring
   for minimal pairs (only 6 sandhi rows exist).
6. **Guard application in Epics 35/38** — the adoption contract is recorded in both epics'
   `Incoming from Epic 29` sections (2026-12-14); the route-level mount points are confirmed when
   each epic defines its study-queue routes (Epic 29 ships the guard; AC1's e2e needs a queue route).
7. **Stepper reconciliation** — spine `Stepper` vs the `wizard` YAML `stepper: ProgressBar`; designer
   to resolve (recommendation: semantic `Stepper` with `aria-current="step"`).
8. **Local component registration** — whether `ToneContourCard` / `TonePairDrills` / `BlueprintStepper`
   get registry entries or the gate composes shared primitives.
9. **Spine `Stepper` barrel re-export** — whether spine `Stepper` joins
   `apps/frontend/src/shared/components/index.tsx`.
