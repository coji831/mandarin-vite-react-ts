---
purpose: "Epic 29 business requirements — the shared Pinyin & tone gate: one-time foundation prerequisite scored on 20 minimal tone-pair drills; status reflects the WAIT verdict (blocked on 34 → 31 → Q11)"
status: planned
last-verified: 2026-12-14
type: epic
---

# Epic 29: Shared Pinyin & Tone Gate

## Epic Summary

**Goal:** every learner, guest included, passes one short pronunciation foundation — Pinyin initials and
finals, the four tones plus neutral, and 20 minimal-pair tone-pair drills — before track-specific study
queues open, with the pass enforced server-side on the learner record.

**Key Points:**

- **Dependency verdict: WAIT.** No tone-gate code, schema field, route, guard, threshold, quota counter
  or 20-item minimal-pair dataset exists in the tree (measured 2026-12-14). The scorer is **Epic 31**,
  which is product-gated on the Q11 validation pass and needs **Epic 34**'s quota substrate; the chain is
  **34 → 31 → Q11 → 29**. Only documentation and specification (Slice 0) may proceed until that chain is
  green — no story here may be implemented or marked `completed`.
- **The gate measures audio or it does not ship.** A gate that measures nothing is worse than no gate
  (BM-3, `business-model.md:147`). The score comes from 31's tone-pair scoring seam; Epic 29 owns the
  aggregation, the threshold, and the guidance that names the failing tone pairs. There is **no fallback
  scoring path** — when the scorer is unavailable the gate errors, never passes.
- **The lock is narrow and server-side.** BM-3 permits one one-time foundation prerequisite: only
  track-specific study queues are gated; browsing, reading, freeform practice and gate retry stay open.
  Enforcement is `tone_gate_passed` on the learner record (`PhaseGate` under Prisma) — never a client
  flag. Guests can pass, receive a server-signed gate token, and pay nothing.
- **Guests are never trapped by quota.** 31 defines the 3+3 daily scoring quota and 34 enforces it. The
  gate must succeed within three scored attempts at worst; a fourth attempt converts to a self-check
  fallback (no scoring call, no vendor cost) rather than a dead end. Exact `3+3` sub-budget semantics
  are an owner decision (TBD).
- **Epic 29 owns the 20-item minimal-pair dataset.** Epic 28's completed scope never built it; the only
  tone-pair rows in the tree are the **6** sandhi reference rows in `TonePair`
  (`apps/backend/prisma/schema.prisma:177-187`, `content/seed/phase2/tone-pairs.json`). Story 29-1 owns
  the gate-specific dataset as inert reference data.
- **BM-3 is already locked; nothing is built yet.** BM-3 is at `docs/business/business-model.md:147`
  (LOCKED, owner-approved 2026-12-12), so AC5 reduces to a doc test asserting the gate wording matches
  the locked rule. Story 29-0 (this pack + design spec) is the only work that may proceed now.

**Status:** Planned — Slice 0 documentation pack complete (2026-12-14); implementation blocked on
34 → 31 → Q11.

**Last Update:** December 14, 2026

## Background

**Scope authority and premise corrections (2026-12-14).** The binding text is
[epic-29.md](../../planning/epics/epic-29.md), which carries **MVP-04** and the **BM-3** amendment it
depends on. It was corrected on 2026-12-14 before this pack was written: the scorer is **Epic 31**
(not 36 — 36 is the Writing Practice Surface); the Blocks list is **30, 35, 38 direct** with 36/37/39
transitive (36 and 39 via 35, 37 via 30); the roadmap's two gated milestones
([epics-25-49.md:70](../../planning/epics-25-49.md)) are now **M1 Gate engine** and **M2 Gate
surface**; AC5 is a doc test against the already-locked BM-3; Epic 29 owns the 20-item minimal-pair
dataset; and the "spine topic gap Tier 1" pointer is superseded by the confirmed component list in
the [design spec](../../issue-implementation/epic-29-shared-pinyin-tone-gate/design-spec.md).

**Measured baseline (2026-12-14).** `tone_gate_passed` / `toneGatePassed` appears only in planning
and business docs. `PhaseGate` (`apps/backend/prisma/schema.prisma:253-275`) has `track` but no tone
gate; the shared TS `PhaseGate` (`packages/shared-types/src/index.ts:13-35`) lacks both.
`GATE_THRESHOLDS` (`apps/backend/src/config/gate-thresholds.ts`) holds six phase-gate constants and no
tone-gate key. `apps/backend/src/modules/` has **15** modules, none for scoring/quota/study;
`ROUTE_PATTERNS` has no tone-gate, scoring or study endpoint. `TonePair` holds 6 sandhi rows and no
drill/score/audio fields. Epic 28's BR records "No tone-gate code exists (Epic 29)"
([epic-28 README](../epic-28-hsk-dataset/README.md)).

**Open owner decisions — TBD, no values invented here:** the threshold value in `GATE_THRESHOLDS`;
the exact `3+3` sub-budget semantics for the gate; the guest gate token TTL/persistence; the route
path and its position (own route vs inside Epic 30's wizard); sign-off on Epic 29 owning the 20-drill
dataset; the route-level placement of `RequireToneGateGuard` in Epics 35/38 (the adoption contract
is recorded in each epic's `Incoming from Epic 29` section, 2026-12-14); the spine `Stepper` vs
wizard-YAML `stepper: ProgressBar` reconciliation; registration of local `ToneContourCard` /
`TonePairDrills` / `BlueprintStepper`; and whether spine `Stepper` joins the shared component barrel
re-export.

**Why the gate exists.** BM-3 (LOCKED, owner-approved 2026-12-12,
[business-model.md:147](../../business/business-model.md)) permits exactly **one** one-time foundation
prerequisite: "the shared Pinyin and tone-pair module must be completed before track-specific study
queues open. It is **not a content wall and not a paid wall** — every visitor, guest included, may pass
it, and no payment unlocks it. L2's prohibition on phase and progression walls is **unchanged**;
enforcement is server-side (`tone_gate_passed` on the learner record), never a client flag." Its
consequence column is the epic's own boundary: "A gate that measures nothing is worse than no gate — it
ships with the ASR tone-pair scorer, not before."

**Why it waits.** The scorer is Epic 31 ([epic-31.md:26](../../planning/epics/epic-31.md): needs 34 and
the Q11 validation pass; "Blocks: 29 — the tone gate has no scorer without it"). Epic 34 owns the
quota counters, `AICallLog` and circuit breaker ([epic-34.md:30](../../planning/epics/epic-34.md)):
"Unblocks: 31, 42, 43, 44". The roadmap puts 31 → 29 at the front of the critical path
([epics-25-49.md](../../planning/epics-25-49.md)). Nothing in the tree contradicts this: there is no
ASR/scoring module among the 15 backend modules, no scoring or tone-gate endpoint in `ROUTE_PATTERNS`,
no quota counter or `AICallLog` model, and no Q11 record. Epic 29 therefore cannot implement or close
until **34 → 31 → Q11** are green; only Slice 0 docs/spec proceed now.

**Why the lock is narrow.** Learn routes are explicitly un-gated since Epic 25 (A25 removed the six
phase-gated Learn routes; `LearnRoutes.tsx` states no route may turn the phase gate into a prerequisite
again). BM-3 narrows that posture only for track-specific study queues. Those queues do not exist yet:
the frontend route constants (`apps/frontend/src/shared/constants/paths.ts`) list `learn/*` and
`practices/*` only — no `/study` constant — and Epics 35 and 38 build the queues. Epic 29 therefore
ships the field, the guard, the error contract and the guest token; Epics 35 and 38 apply the guard to
their queues (the carry-forward is recorded in each epic's `Incoming from Epic 29` section, 2026-12-14)
— and AC1's queue half can only close once one of those routes exists.

**Why the dataset is Epic 29's.** The epic's original dependency on Epic 28 "tone-pair and glue-word
data" no longer holds: Epic 28's completed scope never built a 20-item minimal-pair drill set. The
`TonePair` model holds 6 sandhi reference rows only (`pair-1`…`pair-6`). The gate's 20 drills are
gate-specific and inert; Epic 29 owns them (Story 29-1, owner sign-off TBD).

**Why enforcement is two-part.** Registered learners have a learner record (`PhaseGate`), so
`toneGatePassed` is a persisted server-side boolean there. Guests have no persisted learner row — the
request carries no verifiable token (`OptionalAuthGuard` leaves `req.userId` undefined) — so a guest
pass must be server-verifiable without a client boolean: the design is a server-signed HttpOnly gate
token validated by the guard. Neither guest passability nor the narrow lock may be enforced in the
client.

**Why no route exists to lock yet.** The narrow lock targets track-specific study queues. Epic 29 ships
the guard contract + the field; Epics 35/38 apply it (recorded in their `Incoming from Epic 29`
sections, 2026-12-14); Epic 30's goal router depends on 29 ("the router runs after the gate",
[epic-30.md:42](../../planning/epics/epic-30.md)) and Epic 31 owns the recording/pitch-overlay UI the
drill step reuses. Ownership boundaries are recorded in the design spec.

## User Stories

This epic consists of the following user stories:

1. **Story 29.0: Slice 0 — BR Pack, Design Spec and BM-3 Doc Test** _(link to [`story-29-0-br-pack-and-bm3-doc-test.md`](story-29-0-br-pack-and-bm3-doc-test.md))_
   - As a documentation owner, I want the Epic 29 requirements, implementation spec and a BM-3 wording
     doc test in the repo, so that the gate's scope is reviewable and locked BM-3 cannot drift before
     implementation begins.

2. **Story 29.1: 20-Item Minimal-Pair Drill Dataset** _(link to [`story-29-1-minimal-pair-dataset.md`](story-29-1-minimal-pair-dataset.md))_
   - As a learner, I want 20 minimal-pair tone-pair drills drawn from real two-syllable pairs, so that
     the gate scores isolated tone pairs rather than connected speech.

3. **Story 29.2: `toneGatePassed` Field and `GATE_THRESHOLDS`** _(link to [`story-29-2-tone-gate-field-and-thresholds.md`](story-29-2-tone-gate-field-and-thresholds.md))_
   - As the platform, I want the gate pass stored server-side on the learner record and its threshold
     recorded once in `GATE_THRESHOLDS`, so that enforcement is server-side and the threshold is not a
     magic number.

4. **Story 29.3: Gate Scoring Orchestrator (No Fallback)** _(link to [`story-29-3-scoring-orchestrator.md`](story-29-3-scoring-orchestrator.md))_
   - As a learner, I want my 20 tone-pair drills scored from my audio with guidance naming the pairs I
     missed, so that the pass means something and I know what to review.

5. **Story 29.4: `RequireToneGateGuard`, Error Contract and Guest Gate Token** _(link to [`story-29-4-require-tone-gate-guard.md`](story-29-4-require-tone-gate-guard.md))_
   - As the system, I want a server-side guard that enforces the pass only on track-specific study
     queues and a server-signed token for guests, so that the narrow lock holds without a client flag
     and without blocking browsing.

6. **Story 29.5: Guest Attempt Budget — 3 Scored Attempts, 4th → Self-Check Fallback** _(link to [`story-29-5-guest-attempt-budget.md`](story-29-5-guest-attempt-budget.md))_
   - As a guest, I want the gate to succeed inside the daily demo quota or convert to a self-check path
     instead of trapping me, so that I can still open the track queues without unbounded scoring cost.

7. **Story 29.6: Storybook-First Gate Wizard Surface** _(link to [`story-29-6-wizard-surface.md`](story-29-6-wizard-surface.md))_
   - As a learner, I want a resumable wizard with one task per step — initials and finals reference,
     four tones plus neutral, 20 tone-pair drills — so that I can complete the gate in short steps and
     understand my result.

8. **Story 29.7: Epic 29 Verification Artifact** _(link to [`story-29-7-verification-artifact.md`](story-29-7-verification-artifact.md))_
   - As a maintainer, I want one verification artifact recording the gate-open/closed matrix, guest
     quota evidence, BM-3 doc assertion and no-fallback test evidence, so that the epic can close on
     measured facts.

## Story Breakdown Logic

This epic is divided into stories based on the architect's slices and the roadmap's two-milestone
structure (`epics-25-49.md:70`), plus a Slice 0 documentation story:

- **Slice 0 — Story 29.0** (docs/spec; `planned`) is the only slice that may proceed now: this BR pack,
  the mirrored implementation docs, the design spec, and the BM-3 doc test (Vitest — the repo is
  Vitest-only). It records the WAIT verdict and the open owner decisions.
- **Slice 1 — M1 Gate engine (Stories 29.1–29.5; `planned`, blocked on 34 → 31 → Q11):** the 20-item
  minimal-pair dataset (29.1), the server-side field + threshold constant (29.2), the scoring
  orchestrator over 31's tone-pair seam with no fallback path (29.3), the guard + error contract + guest
  signed token (29.4), and the guest attempt budget with the 4th-attempt self-check fallback (29.5).
- **Slice 2 — M2 Gate surface + verification (Stories 29.6–29.7; `planned`, after M1):** the
  Storybook-first wizard surface (29.6) and the verification artifact (29.7).

Stories build in dependency order: 29.1 → 29.2 → 29.3 → 29.4 → 29.5 → 29.6 → 29.7. Every story status
is `planned` because the dependency verdict is WAIT and no code, schema, route or test exists yet.

## Acceptance Criteria

Epic-level acceptance criteria, mapped to stories and verifiers. AC boxes are never pre-ticked; tick
only when verified against shipped code.

- [ ] AC1 — A new learner cannot reach a track-specific study queue without `tone_gate_passed`; every
      other route stays open (integration test on both halves). _Verify: route-matrix integration test;
      the queue half closes when a study-queue route exists (Epics 35/38). Mapped: 29.4, 29.7._
- [ ] AC2 — The score comes from audio via Epic 31's tone-pair scoring seam. With 31 unavailable the
      epic does not close — asserted by a test that the gate has no fallback scoring path (error, never
      pass). _Verify: Vitest test in 29.3/29.7. Mapped: 29.3, 29.7._
- [ ] AC3 — A guest completes the gate inside the 3+3 quota, on the third scored attempt at worst; a
      fourth attempt offers the self-check fallback rather than a hard stop. _Verify: quota evidence in
      29.5/29.7, blocked on 34 → 31. Mapped: 29.5, 29.7._
- [ ] AC4 — A learner below threshold gets `retry with guidance`, and the guidance names the failing
      tone pairs. _Verify: orchestrator test + payload recorded in 29.3/29.7. Mapped: 29.3, 29.7._
- [ ] AC5 — A doc test asserts the gate's wording matches locked BM-3 at
      `docs/business/business-model.md:147` (BM-3 is already LOCKED, owner-approved 2026-12-12).
      _Verify: Vitest doc test in 29.0/29.7; wording at line 147 is canonical, the change-log rows at
      lines 20 and 258 are not the rule text. Mapped: 29.0, 29.7._
- [ ] AC6 — The pass threshold is recorded once in `GATE_THRESHOLDS` (`apps/backend/src/config/gate-thresholds.ts`)
      and never hard-coded in service code; the value is the owner's BR-time decision. _Verify: code
      review + constant test. Mapped: 29.2._
- [ ] AC7 — The gate ships the 20-item minimal-pair dataset owned by Epic 29 (Epic 28 never built it),
      separate from the 6 existing sandhi `TonePair` rows. _Verify: seed count assertion. Mapped: 29.1._

## Architecture Decisions

- Decision: **Server-side enforcement storage — `toneGatePassed` on Prisma `PhaseGate` + server-signed
  guest gate token (A1)**.
  - Rationale: one persisted source of truth for registered learners (`PhaseGate` is the learner record
    BM-3 names); guests have no persisted learner row, so a signed HttpOnly token validated by the guard
    keeps the pass server-verifiable with zero guest schema and a narrow lock that only wraps queue
    routes.
  - Alternatives considered: A2 (guest row keyed by `deviceUserId` in a server/34 table — couples to 34's
    identity and adds schema), A3 (registered only; guests treated as always open — violates BM-3's
    "every visitor, guest included, may pass it" and is not enforcement), and any client boolean
    (forbidden by BM-3).
  - Implications: token signing/rotation and TTL are required; guest pass is session/day-scoped, not
    permanent. TTL/persistence is an owner decision (TBD).

- Decision: **Scorer integration seam — Epic 29 orchestrates per-drill calls into Epic 31's tone-pair
  scoring seam (B1)**.
  - Rationale: smallest coupling; 29 owns aggregation, threshold comparison and guidance naming failing
    pairs; 31's scorer is reused unchanged and remains the owner of per-drill scoring.
  - Alternatives considered: B2 (a dedicated batch tone-pair endpoint on 31 — blurs ownership of the
    gate rule/threshold), B3 (a local fallback scorer in 29 — forbidden by the epic boundary and BM-3;
    AC2 asserts its absence).
  - Implications: the 31 → 29 contract must carry per-syllable tone verdicts and failing-pair identity;
    when 31 is unavailable the orchestrator errors and never passes.

- Decision: **Wizard surface ownership and spine gap — Epic 29 owns the gate `wizard` surface and
  reuses Epic 31's recording/pitch-overlay UI (C1)**.
  - Rationale: 31 is a hard dependency anyway; no component is invented; the designer composes only
    registry/spine components. Spine-react 0.10.0 ships `Stepper` (not re-exported through
    `apps/frontend/src/shared/components/index.tsx`) and does **not** ship `AudioTransport`, `Waveform`
    or `ToneContour`; local `ToneContourCard`, `TonePairDrills` and `BlueprintStepper` exist under
    `apps/frontend/src/features/foundations/components/` but are not in `.github/component-registry.json`.
  - Alternatives considered: C2 (promote `AudioTransport`/`Waveform`/`ToneContour` to spine first —
    external package change, out of scope), C3 (build local recording/contour components — invents
    components and duplicates 31's UI).
  - Implications: the gate surface depends on 31's UI; `Stepper` vs the wizard YAML's
    `stepper: ProgressBar` and registration of the local components are designer/owner decisions (TBD);
    full composition is in the [design spec](../../issue-implementation/epic-29-shared-pinyin-tone-gate/design-spec.md).

- Decision: **The 20-item minimal-pair dataset is Epic 29's (Story 29.1), inert reference data**.
  - Rationale: Epic 28's completed scope never built it and the only tone pairs in the tree are 6 sandhi
    reference rows; the gate needs exactly 20 minimal pairs.
  - Alternatives considered: extend Epic 28 (reopens a completed dataset epic for gate-specific content),
    derive drill items from the 6 sandhi `TonePair` rows (insufficient count and wrong purpose).
  - Implications: owner sign-off on dataset ownership and content authorship is pending (TBD).

- Decision: **Open owner decisions are recorded as TBD and not invented in docs**.
  - Threshold value in `GATE_THRESHOLDS` (must be set before M1).
  - Exact `3+3` sub-budget semantics for the gate (own cap vs slice of the 6 daily scoring calls).
  - Guest gate token TTL/persistence.
  - Route path + position (own route vs inside Epic 30's wizard; roadmap note "29 is its pronunciation
    step").
  - 20-drill dataset ownership sign-off.
  - Route-level placement of `RequireToneGateGuard` on each Epic 35/38 study-queue route (the
    adoption contract is recorded in both epics' `Incoming from Epic 29` sections, 2026-12-14).
  - Spine `Stepper` vs wizard-YAML `stepper: ProgressBar` reconciliation.
  - Registration of local `ToneContourCard` / `TonePairDrills` / `BlueprintStepper`.
  - Whether spine `Stepper` joins the shared barrel re-export.

## Implementation Plan

1. Slice 0 — land this BR pack, the mirrored implementation docs, the design spec and the BM-3 doc test
   (Story 29.0). **Proceeds now.**
2. Wait for Epic 34 (quota counters / `AICallLog`) → Epic 31 (tone-pair scorer) → Q11 validation pass to
   be green. **Gate: no implementation before this.**
3. M1 — 20-item minimal-pair dataset (29.1).
4. M1 — `toneGatePassed` / `toneGatePassedAt` migration + `GATE_THRESHOLDS` tone-gate constant + shared
   `PhaseGate` type alignment (29.2).
5. M1 — scoring orchestrator over 31's tone-pair seam, no fallback scoring path, guidance names failing
   pairs (29.3).
6. M1 — `RequireToneGateGuard` + `TONE_GATE_REQUIRED` error contract + guest signed gate token; contract
   for Epics 35/38 to apply the guard to study queues only (29.4).
7. M1 — guest attempt budget: ≤3 scored attempts inside 3+3; 4th attempt → self-check fallback (29.5).
8. M2 — Storybook-first wizard surface (`wizard`/focus) with reference steps, 20 drills, guidance and
   self-check states; page-inventory entry when the route lands (29.6).
9. M2 — verification artifact: gate-open/closed matrix, guest quota evidence, BM-3 doc assertion,
   no-fallback test evidence (29.7).

## Risks & mitigations

- Risk: **implementing before the scorer exists** produces a gate that measures nothing — Severity: High
  - Mitigation: the dependency verdict is WAIT; no code/schema/route before 34 → 31 → Q11 are green;
    AC2 asserts the absence of a fallback scoring path.
  - Rollback: n/a until M1 starts; if a stub ever lands, revert it — BM-3 forbids shipping it.

- Risk: **AC1's queue half cannot close inside Epic 29** because no track-specific study-queue route
  exists yet (Epics 35/38) — Severity: High
  - Mitigation: 29.4 ships the guard + error contract; the AC records the cross-epic contract and the
    queue-half verification lands with the first queue route; the carry-forward is recorded in the
    receiving epics' own files (`docs/planning/epics/epic-35.md` and `epic-38.md`, `Incoming from
Epic 29`, 2026-12-14).
  - Rollback: none needed — guard is additive and only bites when applied by 35/38.

- Risk: **guest gate token security** (forgery, replay, over-long lifetime) — Severity: High
  - Mitigation: server-signed, HttpOnly, short-TTL token validated by the guard; no client boolean
    accepted; TTL/persistence is an owner decision (TBD) set before 29.4.
  - Rollback: invalidate by rotating the signing secret — every guest re-takes the gate; registered
    learners are unaffected.

- Risk: **threshold value undefined** or hard-coded — Severity: Medium
  - Mitigation: `GATE_THRESHOLDS` is the single home; owner sets the value before M1; code review
    rejects magic numbers in service code.
  - Rollback: change the constant in one place; the stored `toneGatePassed` is not retroactively
    re-judged without an explicit decision.

- Risk: **3+3 sub-budget semantics ambiguous** — Severity: Medium
  - Mitigation: owner/BR confirms whether the gate's 3 scored attempts are its own cap or a slice of 31's
    6 daily scoring calls; 29.5 consumes 34's quota API rather than owning counters.
  - Rollback: adjust the consumption contract in 29.5; no quota code is owned by 29.

- Risk: **wizard ownership overlap with Epic 30 and Epic 31** — Severity: Medium
  - Mitigation: design spec fixes the boundary (29 = gate surface; 30 = goal router; 31 =
    recording/pitch-overlay UI); the route path/position is an owner decision (TBD).
  - Rollback: if the gate becomes a step inside 30's wizard, the surface moves without changing the
    field, guard or orchestrator.

- Risk: **shared `PhaseGate` type drift** (Prisma has `track`, the shared TS type does not; neither has
  `toneGatePassed`) — Severity: Medium
  - Mitigation: 29.2 aligns `packages/shared-types/src/index.ts` with the Prisma `PhaseGate` fields it
    relies on.
  - Rollback: additive type change only; no consumer breaks on added fields.

- Risk: **no 20-item dataset, and dataset ownership unsigned** — Severity: Medium
  - Mitigation: 29.1 owns it as inert reference data; owner sign-off recorded before M1; the 6 sandhi
    `TonePair` rows are untouched.
  - Rollback: dataset file and seed entry are additive and removable without schema change if the seed
    model stays reference-only.

- Risk: **spine component gap** (`AudioTransport`, `Waveform`, `ToneContour` absent from spine-react
  0.10.0; `Stepper` not re-exported via the shared barrel; local foundations components unregistered) —
  Severity: Low
  - Mitigation: design spec names only confirmed components; the drill step reuses 31's UI; spine
    changes are out of scope; the reconciliation and registration choices are recorded as TBD.
  - Rollback: none needed — nothing in 29 depends on a spine release.

## Implementation notes

- Conventions: follow [backend conventions](../../guides/conventions/backend.md) and
  [SOLID principles](../../knowledge-base/practices/solid-principles.md); frontend work follows the
  [design spec](../../issue-implementation/epic-29-shared-pinyin-tone-gate/design-spec.md) and
  [page archetypes](../../guides/design/page-archetypes.md).
- **No invented endpoints.** `ROUTE_PATTERNS` (`packages/shared-constants/src/index.js`) contains no
  tone-gate, scoring or study endpoint today; any endpoint introduced by 29.3 or 29.4 must be declared
  there before it is documented. No backend module is named unless a folder exists under
  `apps/backend/src/modules/`.
- **Data source.** `TonePair` is Postgres, read by `FoundationsService.getPinyinTonesPool` through
  Prisma and served by `GET /v1/foundations/data/pinyin-tones` (route key `foundationsPinyinTones`).
  The gate's 20-drill dataset is a separate seed source under `content/seed/phase2/` (file name fixed
  at implementation).
- **Enforcement.** Server-side only: `toneGatePassed` on `PhaseGate` for registered learners and the
  signed guest token for guests. No client flag may grant the pass. Browsing, reading, freeform
  practice and gate retry stay open.
- **Status honesty.** Every story stays `planned` until `34 → 31 → Q11` are green and its code is
  verified; never mark a story `completed` while the blocker stands.
- **Tooling.** Tests are Vitest (the repo is Vitest-only); the BM-3 doc test uses the same runner.
- **Template.** This BR follows [`docs/templates/epic-business-requirements-template.md`](../../templates/epic-business-requirements-template.md).
