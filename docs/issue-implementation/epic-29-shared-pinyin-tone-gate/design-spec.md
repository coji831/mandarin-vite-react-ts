---
purpose: "Epic 29 design spec — dependency verdict, premise corrections, measured state, slice/milestone roadmap, the gate wizard design brief, and the Phase 2 design gate (component set and states)"
status: in-progress
last-verified: 2026-12-15
type: implementation
audience: agents
---

# Epic 29 design spec: Shared Pinyin & Tone Gate

> **Source:** BM-3 ([`business-model.md:147`](../../business/business-model.md)) + Epic 29 ACs 1–5
> ([`epic-29.md`](../../planning/epics/epic-29.md)) + investigator findings measured 2026-12-14.
> **BR Reference:** [`docs/business-requirements/epic-29-shared-pinyin-tone-gate/README.md`](../../business-requirements/epic-29-shared-pinyin-tone-gate/README.md)
> **Status:** in-progress — 29-0/29-1/29-2 completed 2026-12-14 (29-1/29-2 verified against the Neon
> dev branch 2026-12-14); 29-4 landed 2026-12-14 and is `in-progress` only for the cross-epic items
> (AC2 queue half → Epics 35/38; AC3 issuance-on-pass → Story 29-3); 29-3/29-5 remain blocked on
> **34 → 31 → Q11**; 29-6/29-7 are M2 (planned). Phase 2 design gate owner-approved 2026-12-14.
> **Updated 2026-12-15:** 29-4 is `completed` for its delivered scope after the 2026-12-15 re-slice
> (AC2 queue-half route-matrix → Epics 35/38 first study-queue stories; AC3 issuance-on-pass →
> Story 29-3 ACs); 29-2 AC4 re-sliced (orchestrator-writes clause → Story 29-3); epic stays
> in-progress and NOT CLOSED.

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
           → Epics 35, 38 (loops open after the gate); Epic 30 is post-gate sequencing only (router unguarded; corrected 2026-12-15)
```

Epic 29 **cannot close** (and 29-3/29-5 cannot implement) until 34 → 31 → Q11 are green. **Owner
proceed decision (2026-12-14):** the owner approved the User Preview Gate and directed implementing
the non-scorer stories in order, one commit each — **29-0 → 29-1 → 29-2 → 29-4** (landed 2026-12-14);
29-3 (scorer orchestrator) and 29-5 (guest attempt budget) remain blocked on 34 → 31 → Q11; 29-6/29-7
stay M2. Story statuses: 29-0/29-1/29-2 `completed` (29-1/29-2 verified against the Neon dev branch
2026-12-14); 29-4 `in-progress` (implementation landed 2026-12-14; remaining ACs are cross-epic —
AC2 queue half in Epics 35/38, AC3 issuance-on-pass in Story 29-3); 29-3/29-5/29-6/29-7 `planned`.
_(Updated 2026-12-15: 29-4 `completed` for its delivered scope after the re-slice; AC2 queue half →
Epics 35/38, AC3 issuance-on-pass → Story 29-3.)_
The Phase 2 design gate was owner-approved on 2026-12-14 (see the last section).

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

## Measured state (2026-12-14, after the owner-approved non-scorer stories landed; line citations refreshed 2026-12-15)

The planning-time baseline (2026-12-14, before implementation) had no tone-gate code, schema, route,
guard, threshold or dataset and 15 backend modules. Re-measured against the tree after commits
`7405e67d`, `e0dbf4ee`, `5ffeefe6` and `73fa8636`:

| Fact                                                | Measured state                                                                                                                                                                                                                                                                                                                                                                                                                | Evidence                                                                                                                       |
| --------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Tone-gate code / schema / route / guard / threshold | **Landed for 29-0/29-1/29-2/29-4.** `apps/backend/src/modules/tone-gate/` (repository, service, Nest controller, types); `PhaseGate.toneGatePassed` / `toneGatePassedAt`; `GATE_THRESHOLDS.TONE_GATE_MIN_CORRECT_PAIRS = 16`; `RequireToneGateGuard`; `ToneGateTokenService`; `ToneGatePassRepository`. **Not built:** scoring orchestrator (29-3), guest attempt budget (29-5), gate surface (29-6); no quota code (Epic 34) | `apps/backend/src/modules/tone-gate/`, `schema.prisma`, `gate-thresholds.ts`, `src/nest/guards/`, `src/shared/infrastructure/` |
| Prisma learner record                               | `PhaseGate` (`schema.prisma:273`, model `:273-307`) has `userId @unique`, `track String?`, `toneGatePassed Boolean @default(false)` (`:290`), `toneGatePassedAt DateTime?` (`:291`)                                                                                                                                                                                                                                           | `apps/backend/prisma/schema.prisma:273-307,290-291`                                                                            |
| Migrations                                          | `20261214121000_add_tone_gate_drill` (ToneGateDrill table) + `20261214122000_add_tone_gate_passed` (two PhaseGate columns); hand-written additive SQL with commented reversal. Both applied to the Neon dev branch 2026-12-14 (`prisma migrate deploy`, exit 0; `prisma migrate status` up to date)                                                                                                                           | `apps/backend/prisma/migrations/`                                                                                              |
| Shared `PhaseGate` type                             | `packages/shared-types/src/index.ts:55-102` — optional additive `track?` (`:62`), `toneGatePassed?` (`:84`), `toneGatePassedAt?` (`:86`); `isPhaseGate` unchanged                                                                                                                                                                                                                                                             | `packages/shared-types/src/index.ts`                                                                                           |
| `GATE_THRESHOLDS`                                   | 7 constants: the six phase-gate constants + `TONE_GATE_MIN_CORRECT_PAIRS: 16` (owner-approved 16 of 20 = 80%; pass = `correctPairs >= threshold`)                                                                                                                                                                                                                                                                             | `apps/backend/src/config/gate-thresholds.ts:31`                                                                                |
| Backend modules                                     | **17** (refreshed 2026-12-15; 16 at the 2026-12-14 measurement): audio, auth, characters, chengyu, foundations, **goal-router**, grammar, health, mnemonics, phonetic-clusters, progression, quiz, radicals, readers, review, **tone-gate**, words — still no ASR/scoring or quota module                                                                                                                                     | `apps/backend/src/modules/` listing                                                                                            |
| Frontend features                                   | **16** (refreshed 2026-12-15; 15 at the 2026-12-14 measurement): auth, character-hub, chengyu, dashboard, foundations, **goal-router**, grammar, lexical-hub, library, phonetic-clusters, progress, quiz, radicals, readers, review, word-hub — no tone-gate feature yet                                                                                                                                                      | `apps/frontend/src/features/` listing                                                                                          |
| `ROUTE_PATTERNS`                                    | `toneGateDrills: "/v1/tone-gate/drills"` (`:36`, GET, public), `toneGateStatus: "/v1/tone-gate/status"` (`:37`, GET, `OptionalAuthGuard`); `ERROR_MESSAGES.TONE_GATE_REQUIRED` (`:161`). `toneGateAttempts` is **not yet declared** (29-3 planned); no study endpoint                                                                                                                                                         | `packages/shared-constants/src/index.js:36-37,161`                                                                             |
| Tone-pair data                                      | `TonePair` holds **6** sandhi reference rows (`pair-1`…`pair-6`), untouched; new `ToneGateDrill` holds **20** inert drills (`gate-01`…`gate-20`)                                                                                                                                                                                                                                                                              | `schema.prisma:177-187`, `schema.prisma:195`; `content/seed/phase2/tone-pairs.json`, `tone-gate-drills.json`                   |
| 20-item minimal-pair drill dataset                  | **Present**: `content/seed/phase2/tone-gate-drills.json` (20 rows) with `content/seed/manifest.json` entry `entries: 20` + sha256; seed-count gate `EXPECTED_TABLE_COUNTS` 26→27 (`ToneGateDrill: 20`)                                                                                                                                                                                                                        | seed file; `manifest.json`; `apps/backend/scripts/verify/verify-seed-counts.ts`                                                |
| `/study`-equivalent queue route                     | **Absent** (frontend route constants list `learn/*`, `practices/*` only; no `study` constant; no backend route)                                                                                                                                                                                                                                                                                                               | `apps/frontend/src/shared/constants/paths.ts`; `ROUTE_PATTERNS`                                                                |
| Backend guards                                      | `AuthGuard`, `OptionalAuthGuard`, `RequireAuthGuard`, **`RequireToneGateGuard`** + shared helpers in `auth-guard.shared.ts`                                                                                                                                                                                                                                                                                                   | `apps/backend/src/nest/guards/`                                                                                                |
| Guest identity                                      | Request-shape only; no guest row; `createGuestPhaseGate()` sentinel `id: "guest-unlocked"`, `isGuest: true`. Guest gate token service landed (`toneGateToken` cookie, `scope: "tone_gate"` + `env` claims, TTL 24 h / 86400)                                                                                                                                                                                                  | `packages/shared-constants/src/index.js`; `apps/backend/src/shared/infrastructure/security/ToneGateTokenService.ts:24-30`      |
| 3+3 quota code                                      | **Absent**; no quota counter, `AICallLog` or circuit breaker (Epic 34 owns)                                                                                                                                                                                                                                                                                                                                                   | `apps/backend/prisma/schema.prisma`; grep                                                                                      |
| Spine components                                    | spine-react 0.10.0 exports `Stepper` at `index.d.ts:1171`; **not** re-exported via `apps/frontend/src/shared/components/index.tsx`; `AudioTransport`, `Waveform`, `ToneContour` **absent**. Design gate resolves: `ProgressBar` + step-position text; no spine `Stepper`                                                                                                                                                      | `apps/frontend/node_modules/@coji831/spine-react/dist/index.d.ts`                                                              |
| Local foundations components                        | `ToneContourCard`, `TonePairDrills`, `BlueprintStepper` exist under `apps/frontend/src/features/foundations/components/`; **not** in `.github/component-registry.json`. Design gate resolves: no local component registration                                                                                                                                                                                                 | file listing; registry grep                                                                                                    |
| BM-3                                                | LOCKED, owner-approved 2026-12-12, at `business-model.md:147` (change log `:20`, `:258`; summary `:182`)                                                                                                                                                                                                                                                                                                                      | `docs/business/business-model.md`                                                                                              |

## Slice and milestone roadmap

**Slice 0 — COMPLETED 2026-12-14 (29-0):**

- **29.0** — BR pack + story docs + this design spec + the BM-3 doc test (`7405e67d`; 6 tests pass).
  Owner decisions recorded 2026-12-14 (no owner TBDs remain).

**Slice 1 — M1 Gate engine (29-3/29-5 blocked on 34 → 31 → Q11):**

- **29.1** — COMPLETED 2026-12-14 (`e0dbf4ee`; fix `9900ab37`; DB verification `06700d61`): 20-item
  minimal-pair drill dataset (`content/seed/phase2/tone-gate-drills.json`, `gate-01`…`gate-20`),
  Prisma `ToneGateDrill`, new `tone-gate` backend module (`GET /v1/tone-gate/drills`); the 6 sandhi
  `TonePair` rows stay untouched. Seeded-table count = 20 and seed idempotency verified against the
  Neon dev branch 2026-12-14 (`prisma migrate deploy`, seed run + second run, DB counts,
  `db:verify:counts`, `db:verify:pipeline:phase2`, DB integration test).
- **29.2** — COMPLETED 2026-12-14 (`5ffeefe6`; DB verification `4d28bd0f`): `toneGatePassed` /
  `toneGatePassedAt` on `PhaseGate` migration; `GATE_THRESHOLDS.TONE_GATE_MIN_CORRECT_PAIRS = 16`;
  shared `PhaseGate` type alignment (optional additive `track`, `toneGatePassed`, `toneGatePassedAt`).
  Migration apply and existing-row default check (`toneGatePassed = false`, `toneGatePassedAt = null`)
  verified against the Neon dev branch 2026-12-14 (`prisma migrate deploy`, `prisma migrate status`,
  `information_schema` query + `PhaseGate` row query).
- **29.3** — PLANNED (blocked on 34 → 31 → Q11): gate scoring orchestrator over Epic 31's tone-pair
  seam — pass computation, per-pair verdict, **guidance names failing pairs**; test asserts **no
  fallback scoring path** (AC2). Owner-approved endpoint decision: `toneGateAttempts =
"/v1/tone-gate/attempts"` (POST, `OptionalAuthGuard`) — not yet declared in `ROUTE_PATTERNS`.
- **29.4** — IN PROGRESS 2026-12-14 (`73fa8636`; fix `f75e0106`): `RequireToneGateGuard` +
  `TONE_GATE_REQUIRED` error contract + guest signed gate token (`ToneGateTokenService`,
  `ToneGatePassRepository`, `GET /v1/tone-gate/status`); contract for Epics 35/38 to apply the guard
  to study-queue routes only (browse, freeform and retry stay open). Remaining: AC2's queue half
  (Epics 35/38) and AC3's issuance-on-pass (Story 29-3).
- **29.5** — PLANNED (blocked on 34 → 31 → Q11): guest attempt budget: ≤3 scored attempts inside
  Epic 31's 3+3 quota; **4th attempt → self-check fallback** (no scoring call, no vendor cost, still
  passable). Registered failure path = `retry with guidance`.

**Slice 2 — M2 Gate surface + verification (after M1; planned):**

- **29.6** — gate wizard surface (`wizard` archetype, `focus` mode, `wizard` measure; route
  `/learn/tone-gate`) — reference steps + 20 drills + guidance/self-check states; shared-component
  stories only (no page/feature story), surface state matrix verified by RTL integration + a11y;
  `ProgressBar` + step-position text (no spine `Stepper`); registered in `.github/page-inventory.json`
  when the route lands.
- **29.7** — PLANNED: verification artifact — gate-open/closed matrix (AC1 both halves), guest quota
  evidence (AC3/AC4), BM-3 doc assertion, no-fallback test evidence.

```
29.0 ─► 29.1 ─► 29.2 ─► 29.4 (29-0/29-1/29-2 completed 2026-12-14; 29-4 completed for delivered scope, re-sliced 2026-12-15 — Epics 35/38 + Story 29-3)
  └─► [34 → 31 → Q11 green] ─► 29.3 ─► 29.5 ─► 29.6 ─► 29.7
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
wizard (`FoundationsPage`, `wizard`/focus in `.github/page-inventory.json`) and the `ReviewView`
completion slot. The foundations local components (`ToneContourCard`, `TonePairDrills`,
`BlueprintStepper`) are **not** registered and are **not** used on this surface (design gate
2026-12-14). `provenance: none` confirmed by the owner 2026-12-14. Any external pattern (e.g.,
speaking-practice apps) must pass the External Borrowing Protocol and be recorded here.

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
┌ top bar (recessed): step position text ("Step N of 4") ───┐
│ rail (collapsed icon)                                      │
│  PageShell(archetype="wizard") → PageStack                  │
│  ┌ stepper: ProgressBar + step position in text ─────────┐ │
│  │  PageHeader eyebrow = "Step N of 4" (single h1,        │ │
│  │  live region) + ProgressBar (step + drill sub-progress)│ │
│  │  step: Box variant="dark"                              │ │
│  │   • reference (reading) OR                             │ │
│  │   • drill card (audio prompt + Epic 31 provider slot + │ │
│  │     minimal-pair contrast)                             │ │
│  │   controls slot:                                      │ │
│  │   [Back ghost]           [Continue / Submit primary]  │ │
│  └───────────────────────────────────────────────────────┘ │
└────────────────────────────────────────────────────────────┘
States: default, hover, focus-visible, active, disabled, submitting, pass, fail, empty, error, edge
A11y: step change announced (role="status" live region), focus to step heading; position stated in text not only a bar
```

Step position uses `ProgressBar` + step-position text (`PageHeader` eyebrow "Step N of 4" + live
region) per the wizard YAML §13; no spine `Stepper` (design gate, owner-approved 2026-12-14).

### 3. Component composition (all confirmed)

Fourteen registry components; no spine `Stepper`; no local component registration (design gate,
owner-approved 2026-12-14). Step position is `ProgressBar` + step-position text (`PageHeader`
eyebrow "Step N of 4" + live region) per the wizard YAML §13.

| Role                            | Component                                                           | Source / state contract                                              |
| ------------------------------- | ------------------------------------------------------------------- | -------------------------------------------------------------------- |
| Page measure/shell              | `PageShell`                                                         | registry (`shared/components`); `archetype="wizard"`                 |
| Page heading                    | `PageHeader`                                                        | registry; single `h1`, `eyebrow` "Step N of 4", CTA slot unused      |
| Vertical rhythm                 | `PageStack`                                                         | registry                                                             |
| Step indicator / drill progress | `ProgressBar`                                                       | registry; step position (4 steps) + drill sub-progress (N of 20)     |
| Step body / containers          | `Box`                                                               | registry; `variant="dark"` step body, `pass`/`fail`/`error` result   |
| Reference cards                 | `Card`                                                              | registry                                                             |
| Metadata / rule labels          | `Badge`                                                             | registry; tone number/name, tone-pattern label                       |
| Pair / syllable labels          | `Chip`                                                              | registry; non-interactive; `aria-pressed` only if a choice appears   |
| Primary/secondary CTA           | `Button variant="primary"` / `Button variant="ghost"` / icon button | registry; Continue/Submit/Retry, Back, play                          |
| Icons (play, check, alert)      | `Icon`                                                              | registry                                                             |
| Loading                         | `Spinner`                                                           | registry                                                             |
| Loading / error surface         | `LoadingScreen` / `ErrorScreen`                                     | registry; scorer unavailable / submit failure + retry (never a pass) |
| Empty (no drills / self-check)  | `EmptyState`                                                        | registry; action slot, still passable, no dead end                   |

The 14 confirmed components: `PageShell`, `PageHeader`, `PageStack`, `ProgressBar`, `Box`, `Card`,
`Badge`, `Chip`, `Button`, `Icon`, `Spinner`, `LoadingScreen`, `ErrorScreen`, `EmptyState`.

**Epic 31 recording/pitch-overlay UI — provider slot.** Step 3 composes up to a provider slot; Epic 31
must land a registered component (registry row + story + closed state set) before step 3 can be built.
Inner states are Epic 31's contract.

**Not used / not available — must NOT be invented in this brief:**

- Spine `Stepper` — not adopted and not re-exported (design gate 2026-12-14); step position is
  `ProgressBar` + step-position text.
- `RadioGroup` — not used (no step presents a choice; `selected` N/A).
- `AudioTransport`, `Waveform`, `ToneContour` — **absent from spine-react 0.10.0 and not in the
  registry**. The recording/playback/pitch-overlay UI is **Epic 31's** ("record/playback + pitch
  overlay"); Epic 29's drill step reuses 31's components via the provider slot. Reference-step audio
  uses the existing audio service behind a spine `Button`/`Icon`. Promoting these to spine is an
  out-of-scope spine change.
- `ToneContourCard`, `TonePairDrills`, `BlueprintStepper` — exist in
  `apps/frontend/src/features/foundations/components/` but are **not in
  `.github/component-registry.json`**; do **not** register them for this surface (design gate
  2026-12-14) — compose the 14 registry components only.
- `PageGrid`, `Modal`, `Tabs`, `Skeleton` — not needed.

**Page inventory:** register the gate route `/learn/tone-gate` as `archetype: wizard`, `mode: focus`,
`measure: wizard` when the route lands (Story 29.6). Owner-approved 2026-12-14: own route; Epic 30
links to it.

### 4. States (gate surface)

#### Component state lists (registry closed sets — story contract)

Shared-component stories cover the registry closed state sets (no page/feature story; the repo's
`storybook-production-alignment` rule forbids page/feature stories).

| Component       | Registry story states on this surface                                       |
| --------------- | --------------------------------------------------------------------------- |
| `PageShell`     | `default`, `variant-catalog`, `reading-surface`                             |
| `PageHeader`    | `default`, `with-description`, `with-eyebrow`, `with-cta` (CTA slot unused) |
| `PageStack`     | `default`, `variant-catalog`                                                |
| `ProgressBar`   | `default`, `empty` (+ indeterminate)                                        |
| `Box`           | `variant-catalog` (`variant="dark"`, `pass`/`fail`/`error`)                 |
| `Card`          | `default`, `edge`                                                           |
| `Badge`         | `variant-catalog`                                                           |
| `Chip`          | `variant-catalog`                                                           |
| `Button`        | `variant-catalog`, `loading`, `disabled`                                    |
| `Icon`          | `default`, `decorative`, `with-title`                                       |
| `Spinner`       | `variant-catalog`, `loading`                                                |
| `LoadingScreen` | `default`                                                                   |
| `ErrorScreen`   | `error`                                                                     |
| `EmptyState`    | `default`, `with-icon`, `with-action`                                       |

#### Surface state matrix (integration/a11y verified — no story)

The 12 gate surface states are covered by RTL integration + a11y tests; no page/feature story and no
registry state additions.

| Surface state   | Where it lives                                                                                                                                           | Verification           |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------- |
| `default`       | step rendered, nothing submitted                                                                                                                         | RTL integration + a11y |
| `hover`         | Button/Chip/Icon (spine contract)                                                                                                                        | component story + RTL  |
| `focus-visible` | ≥2px / 3:1 ring; step change focus moves to PageHeader heading                                                                                           | a11y checks            |
| `active`        | Button pressed                                                                                                                                           | component story        |
| `selected`      | acknowledged reference / drill choice; current 4 steps need no choice → N/A unless 31's drill UI introduces one                                          | RTL if introduced      |
| `disabled`      | Button disabled when step incomplete or locked while in flight                                                                                           | RTL integration        |
| `submitting`    | Button loading + disabled (double-submit guarded) + Spinner; no client pass computation                                                                  | RTL integration        |
| `pass`          | Box variant="pass" + Icon + text + primary Button (never colour alone)                                                                                   | RTL + a11y             |
| `fail`          | Box variant="fail" + retry with guidance: failing pairs from 29-3 payload (id, pair, tonePattern) in Card + Chip/Badge; primary Retry returns to step 3  | RTL integration        |
| `empty`         | EmptyState (no drills returned; guest 4th-attempt self-check review path, action slot, still passable, no dead end)                                      | RTL integration        |
| `error`         | ErrorScreen (fetch/submit/scorer unavailable + retry; never a pass) or inline Box variant="error"                                                        | RTL integration        |
| `edge`          | last step, 320px reflow, mic permission denied, autoplay blocked, resumable mid-drill ("Drill N of 20"), guest attempt 3/4, expired guest token re-entry | RTL + a11y             |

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
- Guests receive a server-signed, HttpOnly gate token on pass — HttpOnly cookie `toneGateToken`,
  signed claims `{ scope: "tone_gate", env }`, TTL 24 h (`TONE_GATE_TOKEN_TTL_SECONDS = 86400`),
  SameSite=Lax, Secure outside dev (owner-approved 2026-12-14); the guard validates signature and
  TTL. No client boolean grants the pass.
- Owner-approved APIs (2026-12-14): `toneGateDrills = "/v1/tone-gate/drills"` (GET, public);
  `toneGateStatus = "/v1/tone-gate/status"` (GET, `OptionalAuthGuard`); `toneGateAttempts =
"/v1/tone-gate/attempts"` (POST, `OptionalAuthGuard` — Story 29-3, not yet implemented and not yet
  declared in `ROUTE_PATTERNS`).
- The lock is narrow: `RequireToneGateGuard` is applied to track-specific study queues only; browsing,
  reading, freeform practice and gate retry stay open.
- Unavailable scorer → error, never pass (AC2).

### 7. Owner decisions (resolved 2026-12-14 — no owner TBDs remain)

1. **Threshold value** — RESOLVED: `GATE_THRESHOLDS.TONE_GATE_MIN_CORRECT_PAIRS = 16` (16 of 20 =
   80%); pass = `correctPairs >= threshold` (Story 29-2).
2. **`3+3` sub-budget semantics** — RESOLVED: the gate's 3 scored attempts are its own cap within the
   daily 3+3 quota; the 4th attempt makes 0 scorer calls → self-check fallback (Story 29-5).
3. **Guest gate token TTL/persistence** — RESOLVED: HttpOnly cookie `toneGateToken`, signed
   `{ scope: "tone_gate", env }`, TTL 24 h (`TONE_GATE_TOKEN_TTL_SECONDS = 86400`), SameSite=Lax,
   Secure outside dev (Story 29-4).
4. **Route path + position** — RESOLVED: own route `/learn/tone-gate`; Epic 30 links to it.
5. **20-drill dataset ownership** — RESOLVED: Epic 29 owns `content/seed/phase2/tone-gate-drills.json`
   (`gate-01`…`gate-20`), model `ToneGateDrill`, inert (no scoring fields) (Story 29-1).
6. **Guard application in Epics 35/38** — RESOLVED: study-queue routes only; carry-forward recorded in
   `epic-35.md` / `epic-38.md` under `Incoming from Epic 29` (2026-12-14).
7. **Stepper reconciliation** — RESOLVED (design gate): `ProgressBar` + step-position text per the
   wizard YAML §13; no spine `Stepper` adoption.
8. **Local component registration** — RESOLVED (design gate): no local component registration; compose
   the 14 registry components; `ToneContourCard` / `TonePairDrills` / `BlueprintStepper` are not
   registered or used; Epic 31 recording/pitch-overlay UI via a provider slot.
9. **Spine `Stepper` barrel re-export** — RESOLVED (design gate): not re-exported; no spine `Stepper`.

**Remaining dependency (not an owner TBD):** Epic 31 must land a registered component (registry row +
story + closed state set) for the recording/pitch-overlay UI before Story 29-6 can build drill step 3;
inner states are Epic 31's contract.

---

## Phase 2 design gate — component set and states

Owner-approved 2026-12-14 (User Preview Gate; uiux-designer deliverable).

### Archetype confirmation

`wizard` — [`docs/guides/design/page-archetypes.md`](../../guides/design/page-archetypes.md) §13:
mode `focus`, measure `wizard` (720px), chrome rail collapsed / top-bar recessed, anatomy `stepper` →
`step` → `controls`, CTA slot at the bottom of the step (primary `Button`, ghost `Back`). Matches
`/learn/foundations` (`FoundationsPage`). `provenance: none`.

Page-inventory target when the route lands (Story 29.6): route `/learn/tone-gate`, archetype `wizard`,
mode `focus`, chrome `{ rail: "collapsed", topbar: "recessed" }`, anatomy
`{ shell: "PageShell", measure: "wizard", gutter: "default", header: "PageHeader" }`, status
`conforms`; the page component name and status are fixed at implementation when the route row lands.

### Component set and state lists (14 registry components — story contract)

| Component       | Tier   | States on this surface · registry story states                                                                                                                   |
| --------------- | ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PageShell`     | detail | frame owns measure/pad (`archetype="wizard"`) · `default`, `variant-catalog`, `reading-surface`                                                                  |
| `PageHeader`    | detail | step heading single `h1`; `eyebrow` = "Step N of 4" · `default`, `with-description`, `with-eyebrow`, `with-cta` (CTA slot unused)                                |
| `PageStack`     | detail | vertical rhythm · `default`, `variant-catalog`                                                                                                                   |
| `ProgressBar`   | detail | step position (4 steps) + drill sub-progress (N of 20) · `default`, `empty` (+ indeterminate)                                                                    |
| `Box`           | detail | step body `variant="dark"`; result `pass`/`fail`/`error`; inline validation error · `variant-catalog`                                                            |
| `Card`          | detail | reference blocks (steps 1–2), guidance blocks · `default`, `edge`                                                                                                |
| `Badge`         | detail | tone number/name, tone-pattern label · `variant-catalog`                                                                                                         |
| `Chip`          | detail | non-interactive pair/syllable labels (interactive + `aria-pressed` only if a choice appears) · `variant-catalog`                                                 |
| `Button`        | detail | `primary` (Continue/Submit/Retry), `ghost` (Back), `icon` (play); default/hover/focus-visible/active/disabled/loading · `variant-catalog`, `loading`, `disabled` |
| `Icon`          | detail | play/check/alert glyphs, decorative `aria-hidden`, `role="img"`+title when meaningful · `default`, `decorative`, `with-title`                                    |
| `Spinner`       | detail | inline loading · `variant-catalog`, `loading`                                                                                                                    |
| `LoadingScreen` | detail | step/route loading, gate status read · `default`                                                                                                                 |
| `ErrorScreen`   | detail | scorer unavailable / submit failure + retry (never a pass) · `error`                                                                                             |
| `EmptyState`    | detail | no drills returned; guest 4th-attempt self-check fallback; action slot · `default`, `with-icon`, `with-action`                                                   |

### Surface state matrix (integration/a11y verified — no story)

| Surface state   | Where it lives                                                                                                                                           | Verification           |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------- |
| `default`       | step rendered, nothing submitted                                                                                                                         | RTL integration + a11y |
| `hover`         | Button/Chip/Icon (spine contract)                                                                                                                        | component story + RTL  |
| `focus-visible` | ≥2px / 3:1 ring; step change focus moves to PageHeader heading                                                                                           | a11y checks            |
| `active`        | Button pressed                                                                                                                                           | component story        |
| `selected`      | acknowledged reference / drill choice; current 4 steps need no choice → N/A unless 31's drill UI introduces one                                          | RTL if introduced      |
| `disabled`      | Button disabled when step incomplete or locked while in flight                                                                                           | RTL integration        |
| `submitting`    | Button loading + disabled (double-submit guarded) + Spinner; no client pass computation                                                                  | RTL integration        |
| `pass`          | Box variant="pass" + Icon + text + primary Button (never colour alone)                                                                                   | RTL + a11y             |
| `fail`          | Box variant="fail" + retry with guidance (failing pairs from 29-3 payload in Card + Chip/Badge); primary Retry returns to step 3                         | RTL integration        |
| `empty`         | EmptyState (no drills returned; guest 4th-attempt self-check review path, action slot, still passable, no dead end)                                      | RTL integration        |
| `error`         | ErrorScreen (fetch/submit/scorer unavailable + retry; never a pass) or inline Box variant="error"                                                        | RTL integration        |
| `edge`          | last step, 320px reflow, mic permission denied, autoplay blocked, resumable mid-drill ("Drill N of 20"), guest attempt 3/4, expired guest token re-entry | RTL + a11y             |

### Step map

1. Initials/finals reference (`PageHeader` "Step 1 of 4", `ProgressBar` 25%, `Card`s + audio
   `Button`/`Icon`, Continue).
2. Four tones + neutral (50%, same shape, Back + Continue).
3. 20 tone-pair drills, resumable (75% + drill `ProgressBar` + "Drill N of 20" text, `Box
variant="dark"` prompt, audio prompt, Epic 31 provider slot, Back + Submit disabled until recorded
   / loading in flight).
4. Server-driven result/guidance (100%, pass / fail-with-guidance / self-check `EmptyState` / error,
   no client pass logic).

### Brief defects resolved (designer decision, owner-confirmed 2026-12-14)

1. **`Stepper` not briefable** → `ProgressBar` + step-position text (`PageHeader` eyebrow "Step N of
   4" + live region). Do not adopt or re-export spine `Stepper`.
2. **Epic 31 recording UI has no registered component contract** → 29-6 composes up to a provider
   slot; Epic 31 must land a registered component (registry row + story + closed state set) before
   step 3 can be built. Inner states are 31's contract.
3. **"Storybook-first / stories for the 12 states" contradicts repo rules**
   (`storybook-production-alignment` forbids page/feature stories; `ALLOWED_STATES` lacks
   hover/focus-visible/active/selected/submitting/pass/fail) → shared-component stories only; the gate
   surface gets no page/feature story; surface states via RTL integration + a11y; no registry state
   additions.

### Owner approval (2026-12-14)

The owner approved the design gate at the User Preview Gate: `ProgressBar` over `Stepper`;
shared-component stories only (no page/feature story; surface states via RTL integration + a11y); no
local component registration; Epic 31's recording/pitch-overlay UI via a provider slot;
`provenance: none`; route `/learn/tone-gate` (own route; Epic 30 links to it).
