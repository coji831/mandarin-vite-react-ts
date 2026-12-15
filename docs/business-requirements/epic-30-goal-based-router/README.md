---
purpose: "Epic 30 business requirements — the goal-based router: three questions (objective, timeline, handwriting tolerance), an explicit not-sure option, a certification-gated syllabus preference and preview-both-loops before committing; carries MVP-03. Slice 0 docs completed 2026-12-15; 12 owner decisions approved 2026-12-15; M1 (30-1…30-5) unblocked for implementation; M2 (30-6…30-8) blocked on Epics 35/38 and Story 29-6"
status: in-progress
last-verified: 2026-12-15
type: epic
---

# Epic 30: Goal-Based Router

## Epic Summary

**Goal:** choose a track honestly — three questions (objective, timeline, handwriting tolerance) set
`track` and a weekly study-hour target, and the learner may preview both loops before committing.

**Key Points:**

- **Slice verdict: M1 is implementable now on Epic 27's substrate; M2 is blocked on Epics 35/38 and
  Story 29-6.** Epic 27 landed the track substrate (`PhaseGate.track`, append-only
  `LearnerTrackHistory`, `LEARNING_TRACKS`, `TRACK_SOURCES`, and `LearnerTrackService.setTrack` as the
  only writer, exported from `ProgressionModule`). Epic 28 has **no** preview content (`UI: none`:
  `docs/planning/epics/epic-28.md:97`), Epic 29 has the gate substrate but no `/learn/tone-gate` route
  yet (Story 29-6 is `planned`), and 29-3/29-5 are blocked on **34 → 31 → Q11**. **M1** = decision
  matrix + storage + API + wizard surface (no fake preview); **M2** = real preview (Epics 35/38),
  post-gate wiring (Story 29-6), verification. Epic 30 cannot close today.
- **`track` is written only through `LearnerTrackService.setTrack(userId, track, source)` — and the
  service defaults `source` to `"manual"`.** Epic 30 must pass `TRACK_SOURCES.GOAL_ROUTER`
  (`"goal_router"`) or every router write is misattributed in `LearnerTrackHistory`. A same-value set
  returns `{ changed: false }` and appends no history row; `null` means "not chosen" and is never
  defaulted.
- **`weeklyStudyHours`, the syllabus preference and the "not sure" intent have no storage today.** The
  router needs a new additive field set (owner decision Q4 approved 2026-12-15, option A1: nullable
  columns on `PhaseGate` — `weeklyStudyHours`, `syllabusPreference`, `goalObjective`; raw answers
  optional) and an API; `weeklyStudyHours` is also Epic 37's dependency (configurable, default 2 h —
  `docs/planning/epics/epic-37.md:39,44`). `GET /v1/progression/phase-gate` already returns `track` on
  the wire and is undocumented in OpenAPI (the 200 schema is a bare `type: object`,
  `apps/backend/src/shared/docs/openapi.yaml:637-638`).
- **Preview is honest or it does not ship.** Epic 28 has no preview content and the loops (Epics
  35/38) are unbuilt, so AC3's real sample of both loops is **M2-gated** on Epics 35/38 exposing
  preview providers. M1 renders an honest `EmptyState`, never a fabricated sample. Preview is
  read-only (no POST, no `setTrack`); only the explicit confirm CTA commits.
- **Design is resolved; the gate is UX sequencing, not authorization.** `wizard` archetype (`focus`,
  measure `wizard` 720px), route `/learn/goal-router` (owner-approved Q7, 2026-12-15; separate
  settings card deferred), 18
  registry components, `ProgressBar` + step-position text instead of spine `Stepper`,
  shared-component stories only (no page/feature story), `provenance: none`. The router is not
  guarded; `RequireToneGateGuard` stays on track-specific study queues (Epics 35/38).
- **Owner decisions approved — 12 items, APPROVED 2026-12-15 (owner: "approve with the
  recommendation"; owner approved the architect's recommended default on every item).** Decision
  matrix as proposed (Q1 — certification → `standard_hsk`; not_sure → `standard_hsk` +
  `goalObjective = not_sure`; everyday → `fast_casual` when handwriting = avoid, or handwriting =
  some with horizon ≤ 6 months, else `standard_hsk`); timeline → `weeklyStudyHours` 7/5/3/2 (Q2);
  syllabus option (a) — show/default `"2025"` (HSK 3.0) only, never an unmodelled "HSK 2.0" choice
  (Q3); storage option A1 — extend `PhaseGate` with nullable columns (`weeklyStudyHours`,
  `syllabusPreference`, `goalObjective`; raw answers optional), `track` written only via
  `LearnerTrackService.setTrack(..., TRACK_SOURCES.GOAL_ROUTER)` (Q4); guest option (a) —
  session-local, sign-in handoff (Q5); re-run option (a) — router re-run allowed either way at record
  level, Fast Casual → Standard routes through Epic 41's bridge when available, reverse bridge
  post-v1 EXP-02 (Q6); route `/learn/goal-router`, separate settings card deferred (Q7); milestone
  option (a) — M1 (30-1…30-5) approved now, M2 (30-6…30-8) blocked (Q8); preview option B1 —
  loop-owned preview provider seam, real sample in M2, never a fabricated preview (Q9); ordering
  option C1 — UX sequencing only, no router guard (Q10); field naming `goalObjective` (Q11);
  studied-item residual — no Epic 30 story blocked, carried as a one-line BR-time note (Q12). The
  full record is in the
  [design spec](../../issue-implementation/epic-30-goal-based-router/design-spec.md) §11.

**Status:** In Progress — Slice 0 (Story 30.0: docs pack, design spec, premise corrections) completed
2026-12-15; 12 owner decisions approved 2026-12-15; M1 (30-1…30-5) unblocked for M1 implementation;
M2 (30-6…30-8) remains blocked on Epics 35/38 and Story 29-6 (and 29-3/29-5 → 34 → 31 → Q11). No
implementation story has started; **close readiness: NOT CLOSED**.

**Last Update:** December 15, 2026

## Background

**Scope authority and premise corrections (2026-12-15).** The binding text is
[epic-30.md](../../planning/epics/epic-30.md), which carries **MVP-03** and the BM-4 dual-path shape it
depends on (`docs/business/business-model.md:21,45`). Twelve stale or measured-false premises were
corrected in the epic on 2026-12-15 before this pack was written: (1) spine `Stepper` →
`ProgressBar` + step-position text per the wizard archetype §13 (spine-react 0.10.0 ships `Stepper`,
but `apps/frontend/src/shared/components/index.tsx` does not re-export it and it is not in
`.github/component-registry.json`); (2) "Storybook-first wizard" → shared-component stories only
(page/feature stories are retired:
`.github/instructions/storybook-production-alignment.instructions.md:8-9`); (3) "needs 28 (preview
content)" → Epic 28 has no preview content; Epics 35/38 own the real preview; (4) the missing
`Incoming from Epic 29 (recorded 2026-12-14)` section added; (5) "HSK 2.0 / 3.0" → the modelled
`HSK_SYLLABUSES` values (`"2025"` default, `"2021-draft"`), with no HSK 2.0 model in the tree; (6)
"changeable later" vs Epic 41's unidirectional bridge recorded as an owner decision (Q6, approved
2026-12-15); (7)
`weeklyStudyHours` needs a new additive field + API, and the `setTrack` source-default trap annotated;
(8) AC3 recorded as M2-gated with an explicit preview-does-not-commit definition; (9) UI scope
resolved by the design spec rather than "resolves at BR against spine"; (10) `last-verified` bumped,
and `UI-FIX-01` flagged as an external pack reference not present in this repository (the behaviour
stands as stated in the epic); (11) the Blocks cross-reference gap with `epic-35.md`, `epic-38.md`
and `epic-40.md` (their dependency lines do not list 30) recorded; (12) the studied-item residual
note carried as a one-line BR-time item. The full 12-row table is in the
[design spec](../../issue-implementation/epic-30-goal-based-router/design-spec.md).

**Unverified pack references.** `MVP-03` appears only in `epic-30.md` and in the generated
`docs/README.md` index; no MVP catalogue entry exists in the repository. `UI-FIX-01` is cited only in
`docs/planning/epics/epic-30.md:34-36` and has no definition anywhere in the tree. Both are carried as
pack references, not as verified sources.

**Measured tree (2026-12-15).** `apps/backend/src/modules/` has **16** modules (audio, auth,
characters, chengyu, foundations, grammar, health, mnemonics, phonetic-clusters, progression, quiz,
radicals, readers, review, tone-gate, words) — no `goal-router` module. `apps/frontend/src/features/`
has **15** features (auth, character-hub, chengyu, dashboard, foundations, grammar, lexical-hub,
library, phonetic-clusters, progress, quiz, radicals, readers, review, word-hub) — no goal-router
feature. Prisma `PhaseGate` (`apps/backend/prisma/schema.prisma:273-300`) carries `track String?`
(`:279`), `toneGatePassed` (`:283`) and `toneGatePassedAt` (`:284`); `LearnerTrackHistory` is at
`:305-314`. `packages/shared-constants/src/learning-tracks.js` defines `LEARNING_TRACKS` (`:12-15`),
`TRACK_SOURCES` (`:21-25`) and `isLearningTrack` (`:34-36`). `LearnerTrackService` is at
`apps/backend/src/modules/progression/services/LearnerTrackService.ts:22-52` and exported by
`ProgressionModule` (`nest/progression.module.ts:59`), not by the module barrel
(`modules/progression/index.ts:20-21`). The shared `PhaseGate` type
(`packages/shared-types/src/index.ts:13-49`) has an optional untyped `track?: string | null` (`:20`).
`ROUTE_PATTERNS` (`packages/shared-constants/src/index.js`) declares
`progressionPhaseGate: "/v1/progression/phase-gate"` (`:19`),
`toneGateDrills: "/v1/tone-gate/drills"` (`:36`) and
`toneGateStatus: "/v1/tone-gate/status"` (`:37`) — no goal-router, track or preview route. The
frontend route constants (`apps/frontend/src/shared/constants/paths.ts:10-63`) list no goal-router,
tone-gate or onboarding constant. `.github/page-inventory.json` has **1** wizard entry
(`/learn/foundations`, `FoundationsPage`, `wizard`/`focus`, `conforms`).
`.github/component-registry.json` lists **46** components; the 18 named in the design brief are all
present.

**Why the router exists.** BM-4 adopts the dual-path product shape — two tracks over one vocabulary
layer (`docs/business/business-model.md:21,45`) — and BM-4's beginner-overwhelm mitigation is this
epic: the goal-based router commits the learner to one track's pacing (`business-model.md:127`). The
epic's own evidence base cannot say which track a given learner needs on day one, which is why the
router asks three questions, offers an explicit "not sure — start Standard HSK, changeable later"
option, and previews both loops before committing.

**Why preview is honest or absent.** Epic 28 is dataset-only (`UI: none`) and records "no surfaces"
rather than a preview (`docs/business-requirements/epic-28-hsk-dataset/README.md:160`; impl
`docs/issue-implementation/epic-28-hsk-dataset/README.md:33`). No preview/sample/loop endpoint or
data source exists in the tree, and Epics 35/38 (the two loop composers) are unbuilt. AC3's "real
sample of both loops" therefore has no content source today; the owner-approved design (Q9,
2026-12-15 — option B1) is a loop-owned preview provider seam with an honest `EmptyState` in M1 —
never a fabricated sample.

**Why the gate is sequencing, not authorization.** BM-3's lock is deliberately narrow: it applies
only to track-specific study queues (`business-model.md:147`). Epic 29 owns the gate surface at
`/learn/tone-gate` (Epic 30 links to it), and `RequireToneGateGuard` applies to study queues only
(see Epics 35/38 `Incoming from Epic 29`, recorded 2026-12-14). Guarding the router would widen that
lock and couple Epic 30 to the blocked 34 → 31 → Q11 chain. Owner decision Q10 approved 2026-12-15
(option C1): UX sequencing only (gate → router → loops), no guard on the router, with the post-gate
wiring in M2 (Story 30.7) once Story 29-6 lands.

**Why "changeable later" needed a decision.** Epic 41's bridge is unidirectional in v1 (Fast Casual →
Standard HSK; the reverse is the post-v1 reverse bridge, EXP-02 — `docs/planning/epics/epic-41.md:14`),
and Story 27-3 BR rule 4 leaves "whether returning to `fast_casual` is offered" as an Epic 30 product
decision, not a lock in the data
(`docs/business-requirements/epic-27-lexical-mastery-spine/story-27-3-learner-track-and-history.md:60-62`).
Owner decision Q6 was approved 2026-12-15 (option (a)): the router re-run is allowed either way at
record level; Fast Casual → Standard routes through Epic 41's bridge when available; the reverse
bridge remains post-v1 EXP-02.

**Residual studied-item note (recorded 2026-12-15).** `epics-25-49.md:306` flagged the "studied-item"
definition (Q3/G3) as a pre-epic-30 need. Feature-validation records G3 as needed before **Epic 42**
(proposed predicate: `SrsCardState.state != New` OR a successful quiz attempt —
`docs/business/research/feature-validation-2026.md:89,156`). Owner decision Q12 approved 2026-12-15:
no Epic 30 story is blocked; carried here as a one-line BR-time note; it is a 42-facing definition.

## User Stories

This epic consists of the following user stories:

1. **Story 30.0: Slice 0 — BR Pack, Implementation Spec, Design Spec and Premise Corrections** _(link to [`story-30-0-br-pack-design-spec-and-premise-corrections.md`](story-30-0-br-pack-design-spec-and-premise-corrections.md))_
   - As a documentation owner, I want the Epic 30 requirements, implementation spec and design spec in
     the repository with the epic's stale premises corrected, so that the router's scope is reviewable
     and stale premises cannot steer implementation.

2. **Story 30.1: Decision Matrix, Shared Constants and Types** _(link to [`story-30-1-decision-matrix-shared-constants-and-types.md`](story-30-1-decision-matrix-shared-constants-and-types.md))_
   - As the platform, I want the three-question decision matrix, option values, timeline → hours table
     and validation in one pure shared module, so that every path produces one track deterministically
     and the server can recompute it.

3. **Story 30.2: Storage Migration, Shared Type and OpenAPI** _(link to [`story-30-2-storage-migration-shared-type-and-openapi.md`](story-30-2-storage-migration-shared-type-and-openapi.md))_
   - As the platform, I want the router's goal state stored on the learner record with typed shared
     fields and a documented phase-gate payload, so that the router has a persistent home and the
     contract does not drift.

4. **Story 30.3: Goal-Router Backend API** _(link to [`story-30-3-goal-router-backend-api.md`](story-30-3-goal-router-backend-api.md))_
   - As a registered learner, I want my goal answers validated, recomputed server-side and written
     through `LearnerTrackService.setTrack` with `source = "goal_router"`, so that my track and the
     switch history are recorded authoritatively.

5. **Story 30.4: Guest and Session-Boundary Semantics** _(link to [`story-30-4-guest-and-session-boundary-semantics.md`](story-30-4-guest-and-session-boundary-semantics.md))_
   - As a guest, I want to complete the router and keep my choice on this device until I sign in, so
     that I can start without an account and still persist my track later.

6. **Story 30.5: Goal-Router Wizard Surface** _(link to [`story-30-5-goal-router-wizard-surface.md`](story-30-5-goal-router-wizard-surface.md))_
   - As a learner, I want a four-step wizard (`Step N of 4`) with three questions, an explicit "not
     sure" option, a certification-gated syllabus field and a confirm step, so that I choose a track
     honestly.

7. **Story 30.6: Preview-Both-Loops Provider Seam and Real Sample** _(link to [`story-30-6-preview-both-loops-provider-seam.md`](story-30-6-preview-both-loops-provider-seam.md))_
   - As a learner, I want a real, read-only preview of both loops before committing, so that I can see
     each pacing without the preview writing my track.

8. **Story 30.7: Post-Gate Flow Wiring** _(link to [`story-30-7-post-gate-flow-wiring.md`](story-30-7-post-gate-flow-wiring.md))_
   - As a learner, I want the gate and the router to link to each other in product order (gate →
     router → loops), so that I know where I am without the router being locked by the gate.

9. **Story 30.8: Epic 30 Verification Artifact** _(link to [`story-30-8-epic-30-verification-artifact.md`](story-30-8-epic-30-verification-artifact.md))_
   - As a maintainer, I want one verification artifact recording the full 36-row decision matrix, the
     preview-does-not-commit evidence, the session/history evidence, the not-sure intent evidence and
     the guest/a11y evidence, so that the epic can close on measured facts.

## Story Breakdown Logic

This epic is divided into stories based on the architect's slices, mirroring Epic 29's Slice 0 / M1 /
M2 structure, plus a Slice 0 documentation story:

- **Slice 0 — Story 30.0** (`completed` 2026-12-15): this BR pack, the mirrored implementation docs,
  the design spec carrying the architect's design brief, the 12 premise corrections applied to
  `docs/planning/epics/epic-30.md`, the `Incoming from Epic 29` section, and the 12 owner decisions
  recorded and approved 2026-12-15 with the recommended defaults.
- **Slice 1 — M1 Router engine, commit path and wizard surface (unblocked for M1 implementation —
  Q8 approved 2026-12-15; green on Epic 27's substrate):** 30.1 (`planned` — decision matrix, shared
  constants and types + exhaustive 36-row table test; Q1/Q2/Q3 approved 2026-12-15), 30.2 (`planned` —
  storage migration, shared type, OpenAPI; Q4 approved 2026-12-15, option A1), 30.3 (`planned` —
  goal-router backend API through `LearnerTrackService.setTrack(..., "goal_router")`), 30.4
  (`planned` — guest and session-boundary semantics; Q5 approved 2026-12-15, option (a)), 30.5
  (`planned` — goal-router wizard surface at `/learn/goal-router`; Q7 approved 2026-12-15; preview
  real sample and post-gate link blocked on 30.6/30.7).
- **Slice 2 — M2 Blocked slice (preview, gate integration, verification):** 30.6 (`planned` — blocked
  on Epics 35/38 exposing preview providers), 30.7 (`planned` — blocked on Story 29-6 `/learn/tone-gate`
  and real pass state from 29-3/29-5, themselves blocked on 34 → 31 → Q11), 30.8 (`planned` —
  partially M1, fully M2; Epic close waits for M2). M2 remains blocked (Q8 approved 2026-12-15:
  M1 30-1…30-5 unblocked, M2 30-6…30-8 blocked).

Stories build in dependency order: 30.1 → 30.2 → 30.3 → 30.4 → 30.5 → 30.6 → 30.7 → 30.8. Story
statuses are set from the tree: 30-0 `completed` 2026-12-15; 30-1…30-8 `planned`.

## Acceptance Criteria

Epic-level acceptance criteria, mapped to stories and verifiers. AC boxes are never pre-ticked; tick
only when verified against shipped code.

- [ ] AC1 — Each path through the three questions produces exactly one of the two tracks,
      deterministically (36-row table test: 3 objectives × 4 horizons × 3 handwriting tolerance over
      the decision matrix; 30 `standard_hsk`, 6 `fast_casual`; the server recomputes and validates).
      _Verify: Vitest table test + API validation tests. Mapped: 30.1, 30.3, 30.5, 30.8._
- [ ] AC2 — "Not sure" routes to Standard HSK, is labelled as changeable, and writes that intent to the
      record (`goalObjective = "not_sure"` — field name approved Q11, 2026-12-15) with
      `LearnerTrackHistory.source = "goal_router"`. _Verify: table test + DB integration test (opt-in
      `RUN_DB_WRITE_TESTS=1`) + rendered copy. Mapped: 30.1, 30.2, 30.3, 30.5, 30.8._
- [ ] AC3 — Preview mode renders a real sample of both loops and returns without writing `track`.
      **M2-gated on Epics 35/38 preview providers** — no preview content source exists today. Honest
      interim state: no fabricated preview. Preview-does-not-commit = read-only GET (no POST, no
      `setTrack`, no history row) + explicit commit boundary. _Verify: integration test (preview then
      `PhaseGate.track` unchanged / no history row) + RTL test (no decision POST, no storage write) +
      commit test (one POST, one `goal_router` history row). Mapped: 30.5, 30.6, 30.8._
- [ ] AC4 — The chosen track survives a session boundary, and the choice appears in the switch history.
      Asserted for registered learners (`LearnerTrackHistory` row with `source = "goal_router"`,
      `previousTrack = null`); guest evidence is session-local only (owner-approved Q5,
      2026-12-15). _Verify:
      DB integration test + the `GET /v1/progression/phase-gate` / `usePhaseGate` read path. Mapped:
      30.2, 30.3, 30.4, 30.5, 30.8._

## Architecture Decisions

- Decision: **Storage for goal-router state — extend `PhaseGate` with nullable columns (A1,
  APPROVED 2026-12-15, owner approved the recommended default — Q4).**
  - Rationale: one additive migration on the existing learner record; `GET /v1/progression/phase-gate`
    and `usePhaseGate` already read the row, so the frontend needs no second fetch; matches Epic 27's
    "learner record" precedent. Approved columns: `weeklyStudyHours Int?`,
    `syllabusPreference String?`, `goalObjective String?`, optional raw answers `goalHorizon String?`,
    `handwritingTolerance String?`. `track` stays written only through
    `LearnerTrackService.setTrack(..., TRACK_SOURCES.GOAL_ROUTER)`.
  - Alternatives considered: A2 new `LearnerGoal` (1:1) table + `goal-router` module (cleaner bounded
    context, two writes or a composed response), A3 hybrid (derived values on `PhaseGate`, raw answers
    in a later event/telemetry table).
  - Implications: `PhaseGate` widens; raw answers are flat columns; `LearnerTrackHistory` stays the
    pure track log. Do not add `track` to `User` (identity is not pedagogy — Epic 27 decision) and do
    not revive `LearnerProfile`.

- Decision: **One pure shared decision matrix; the server recomputes and validates (Q1/Q2 APPROVED
  2026-12-15, owner approved the recommended default).**
  - Rationale: AC1's determinism cannot be guaranteed if client and server compute separately; one pure
    shared module (proposed `packages/shared-constants/src/goal-router.js` + `index.d.ts`) with option
    constants, timeline → hours table and `decideGoal(answers)` keeps one table. The backend never
    trusts a client-provided track.
  - Alternatives considered: server-only matrix (client needs the mapping for helper text/prefill),
    client-only matrix (a client boolean would grant a track — forbidden).
  - Implications: the frontend may import the module for display/prefill only; any disagreement is
    resolved in favour of the server response.

- Decision: **Preview-both-loops — loop-owned preview provider seam (B1, APPROVED 2026-12-15, owner
  approved the recommended default — Q9).**
  - Rationale: Epics 35/38 own composition truth; Epic 30 only fetches and renders a read-only sample.
    No fabricated preview (B2 rejected); no drift between two band tables.
  - Alternatives considered: B2 Epic 30 builds a static preview now (duplicates 35/38 band truth and
    labels an inference as a real sample), B3 hybrid summary-only in M1 / real sample in M2 (acceptable
    only if explicitly labelled a summary and not claimed as AC3).
  - Implications: AC3 is M2-gated on Epics 35/38 exposing providers; M1 shows an honest `EmptyState`.

- Decision: **Router ↔ tone-gate ordering — UX sequencing only, no guard on the router (C1,
  APPROVED 2026-12-15, owner approved the recommended default — Q10).**
  - Rationale: BM-3's lock applies to track-specific study queues only (`business-model.md:147`);
    guarding the router would widen the lock and couple Epic 30 to the blocked 34 → 31 → Q11 chain.
  - Alternatives considered: C2 guard/redirect the router on `toneGatePassed` (couples to 29-3/29-5 and
    the missing 29-6 route), C3 merge gate and router into one wizard (violates the owner-approved
    ownership boundary: 29 = `/learn/tone-gate`, 30 = goal router).
  - Implications: post-gate wiring (gate pass CTA → router; router result → `/learn/tone-gate`) is M2,
    Story 30.7, blocked on Story 29-6.

- Decision: **Design brief — `wizard` archetype (`focus`, measure `wizard` 720px), route
  `/learn/goal-router` (APPROVED 2026-12-15 — Q7), 18 registry components, `provenance: none`
  (Q7 APPROVED 2026-12-15).**
  - Rationale: wizard archetype §13 composes `ProgressBar` + step-position text, `Box variant="dark"`,
    `RadioGroup`; `Stepper` in spine-react 0.10.0 is not re-exported by the shared barrel nor in
    `.github/component-registry.json`; Epic 29's design gate (owner-approved 2026-12-14) resolved
    `ProgressBar` over `Stepper` for the sibling wizard. Shared-component stories only; surface states
    via RTL integration + a11y.
  - Alternatives considered: adopting/re-exporting spine `Stepper` (spine change, out of scope), local
    `BlueprintStepper` or a new loop-preview component (unregistered components), page/feature stories
    (retired).
  - Implications: no new component, no spine change, no local component registration; a separate
    `/settings` card for syllabus/hours is deferred (owner-approved Q7, 2026-12-15: re-run the router
    for now).

- Decision: **Owner decisions approved — 12 items, APPROVED 2026-12-15 (owner: "approve with the
  recommendation"; owner approved the recommended default on every item).** Decision matrix as
  proposed (Q1); timeline → `weeklyStudyHours` 7/5/3/2 (Q2); syllabus option (a) — show/default
  `"2025"` (HSK 3.0) only, never an unmodelled "HSK 2.0" choice (Q3); storage option A1 — nullable
  `PhaseGate` columns (`weeklyStudyHours`, `syllabusPreference`, `goalObjective`; raw answers
  optional), `track` written only via `LearnerTrackService.setTrack(..., TRACK_SOURCES.GOAL_ROUTER)`
  (Q4); guest option (a) — session-local, sign-in handoff (Q5); re-run option (a) — router re-run
  allowed either way at record level, Fast Casual → Standard routes through Epic 41's bridge when
  available, reverse bridge post-v1 EXP-02 (Q6); route `/learn/goal-router`, separate settings card
  deferred (Q7); milestone option (a) — M1 (30-1…30-5) approved now, M2 (30-6…30-8) blocked (Q8);
  preview option B1 — loop-owned preview provider seam, real sample in M2, never a fabricated
  preview (Q9); ordering option C1 — UX sequencing only, no router guard (Q10); field naming
  `goalObjective` (Q11); studied-item residual — no Epic 30 story blocked, carried as a one-line
  BR-time note (Q12). The full record is in the
  [design spec](../../issue-implementation/epic-30-goal-based-router/design-spec.md) §11.

## Implementation Plan

1. Slice 0 — land this BR pack, the mirrored implementation docs, the design spec carrying the
   architect's design brief, and the 12 premise corrections in `docs/planning/epics/epic-30.md`
   (Story 30.0). **Completed 2026-12-15.**
2. M1 — decision matrix, shared constants and types + exhaustive 36-row table test (Story 30.1).
   **Planned — unblocked for M1 implementation (Q1/Q2/Q3 approved 2026-12-15).**
3. M1 — storage migration, shared type and OpenAPI for the phase-gate payload + proposed goal-router
   endpoints (Story 30.2). **Planned — unblocked for M1 implementation (Q4 approved 2026-12-15 —
   option A1).**
4. M1 — goal-router backend API calling `LearnerTrackService.setTrack(userId, track, "goal_router")`
   as the sole writer (single transaction, history row, same-value no-op) (Story 30.3). **Planned —
   unblocked for M1 implementation (Q8 approved 2026-12-15).**
5. M1 — guest and session-boundary semantics: session-local guest choice + sign-in handoff; registered
   read path via `GET /v1/progression/phase-gate` (Story 30.4). **Planned — unblocked for M1
   implementation (Q5 approved 2026-12-15 — option (a)).**
6. M1 — goal-router wizard surface at `/learn/goal-router` (four steps, `Step N of 4`, "not sure"
   option, certification-gated syllabus field, confirm/commit; preview step wired to a provider seam
   with an honest `EmptyState`; page-inventory entry when the route lands) (Story 30.5). **Planned —
   unblocked for M1 implementation for questions/confirm/commit (Q7/Q8 approved 2026-12-15); preview
   real sample blocked (30.6); post-gate link blocked (30.7).**
7. M2 — preview-both-loops provider seam + real sample of both loops (Story 30.6). **Planned —
   blocked on Epics 35/38.**
8. M2 — post-gate flow wiring (router link to `/learn/tone-gate`, gate pass → router; no guard on the
   router) (Story 30.7). **Planned — blocked on Story 29-6 (and 29-3/29-5 → 34 → 31 → Q11).**
9. M2 — verification artifact: full 36-row matrix, preview-does-not-commit, session/history, not-sure
   intent, guest and a11y/RTL evidence (Story 30.8). **Planned — partially M1, fully M2.**

## Risks & mitigations

- Risk: **source-default trap** — `LearnerTrackService.setTrack` defaults `source` to `"manual"`; a
  router write that omits the source is misattributed in `LearnerTrackHistory` — Severity: High
  - Mitigation: 30.3 passes `TRACK_SOURCES.GOAL_ROUTER` explicitly; the integration test asserts
    `source = "goal_router"` and `previousTrack = null`; code review checks every call site. Also note
    a same-value re-run returns `{ changed: false }` and appends no history row — the AC4 test must
    start from `track === null`.
  - Rollback: history is append-only — a misattributed row is corrected by a new row with its own
    source, never an edit.

- Risk: **AC3 cannot close without Epics 35/38** — no preview content source exists and the loops are
  unbuilt — Severity: High
  - Mitigation: M2-gated; 30.5 wires the provider seam and renders an honest `EmptyState`; no
    fabricated preview; 30.6 lands when Epics 35/38 expose preview providers.
  - Rollback: none needed — the seam returns null until a provider exists.

- Risk: **fake-preview temptation** (a static "sample session" built inside Epic 30) — Severity: High
  - Mitigation: the design spec's preview contract forbids synthesizing loop composition; band and
    composition truth belongs to Epics 35/38; the verification artifact records only a real sample.
  - Rollback: if a band-only summary is ever wanted it must be labelled a summary, not AC3 (B3, not
    chosen — Q9 approved 2026-12-15: option B1).

- Risk: **router/gate ordering couples Epic 30 to the blocked chain** (34 → 31 → Q11) and widens
  BM-3's narrow lock — Severity: High
  - Mitigation: UX sequencing only; no guard on `/learn/goal-router`; `RequireToneGateGuard` stays on
    track-specific study queues (Epics 35/38); wiring (30.7) is M2 on Story 29-6.
  - Rollback: remove the navigation link; nothing in 30.1–30.5 depends on the gate.

- Risk: **re-run direction vs Epic 41's unidirectional bridge** — Severity: Medium
  - Mitigation: owner decision Q6 approved 2026-12-15 (option (a)): the router re-run is allowed
    either way at record level; Fast Casual → Standard routes through Epic 41's bridge when available;
    the reverse bridge stays post-v1 EXP-02.
  - Rollback: re-run semantics are routing + copy only; `LearnerTrackHistory` already accepts any
    change.

- Risk: **storage decision (PhaseGate columns vs a `LearnerGoal` table) changes the migration** —
  Severity: Medium
  - Mitigation: owner decision Q4 approved 2026-12-15 (option A1 — nullable `PhaseGate` columns); the
    migration is additive; migrations are hand-written additive SQL with a commented reversal, per the
    repo's practice.
  - Rollback: additively nullable columns / a new table drop cleanly.

- Risk: **HSK naming mismatch** — the tree models `"2025"` and `"2021-draft"`
  (`packages/shared-constants/src/hsk-word-counts.js:19-24`), not "HSK 2.0 / 3.0"; the `HSK_SYLLABUS`
  flag resolves from the environment once at backend module load
  (`apps/backend/src/config/hsk.ts:12-20`) — Severity: Medium
  - Mitigation: Q3 approved 2026-12-15 (option (a)) — show/default only the modelled `"2025"` (HSK
    3.0); HSK 2.0 is not modelled and must never be presented as a selectable option; per-learner
    preference is new and Epic 46 consumes it, not the env flag.
  - Rollback: hide the preference field; the default remains `"2025"`.

- Risk: **guest semantics unstated** — guests have no learner row, no `track` in
  `createGuestPhaseGate()` and no history — Severity: Medium
  - Mitigation: Q5 approved 2026-12-15 (option (a)) — guests complete the wizard and preview and commit
    session-locally (`localStorage`), labelled "saved on this device — sign in to save"; sign-in
    offers to persist through the router; AC4 history evidence is asserted for registered learners
    only.
  - Rollback: gate guest commit at sign-in (`GuestUpsell`) if the owner later prefers option (b).

- Risk: **OpenAPI / shared-type drift** — `PhaseGate.track` (and `toneGatePassed`) are returned by
  `GET /v1/progression/phase-gate` but undocumented; the shared `PhaseGate.track` is an untyped
  `string?` — Severity: Medium
  - Mitigation: 30.2 documents the returned fields and adds typed shared fields (`LearningTrack` and
    the new optional fields); `isPhaseGate` stays backward-compatible.
  - Rollback: additive type/schema changes only.

- Risk: **decision matrix computed in two places** — Severity: Medium
  - Mitigation: one pure shared module; the backend recomputes and validates; the client is display
    only.
  - Rollback: none needed — a single module is the source.

- Risk: **"Storybook-first" / spine `Stepper` premises leak into implementation** — Severity: Low
  - Mitigation: corrected in `docs/planning/epics/epic-30.md` on 2026-12-15 and recorded in the design
    spec's premise table; the wizard archetype §13 composes `ProgressBar`; the storybook instruction
    forbids page/feature stories.
  - Rollback: none needed — docs only.

## Implementation notes

- Conventions: follow [backend conventions](../../guides/conventions/backend.md) and
  [SOLID principles](../../knowledge-base/practices/solid-principles.md); frontend work follows the
  [design spec](../../issue-implementation/epic-30-goal-based-router/design-spec.md) and
  [page archetypes](../../guides/design/page-archetypes.md).
- **No invented endpoints.** `ROUTE_PATTERNS` (`packages/shared-constants/src/index.js`) has no
  goal-router, track or preview route: `progressionPhaseGate: "/v1/progression/phase-gate"` (`:19`,
  GET `@Get("phase-gate")` at `progression-nest.controller.ts:147` and PUT `@Put("phase-gate")` at
  `:202`), `toneGateDrills: "/v1/tone-gate/drills"` (`:36`, GET),
  `toneGateStatus: "/v1/tone-gate/status"` (`:37`, GET). `POST /v1/goal-router/decisions` and
  `GET /v1/goal-router/preview` are **proposed** in the design spec (not implemented, not in
  `ROUTE_PATTERNS`; the endpoint names are set when implemented in 30.3/30.6). No `goal-router`
  backend module exists
  (`apps/backend/src/modules/` has 16 modules: audio, auth, characters, chengyu, foundations, grammar,
  health, mnemonics, phonetic-clusters, progression, quiz, radicals, readers, review, tone-gate,
  words).
- **Data source.** `track` is Postgres on `PhaseGate` (`apps/backend/prisma/schema.prisma:279`),
  written only via `LearnerTrackRepository.setTrack` — one `prisma.$transaction`
  (`apps/backend/src/modules/progression/repositories/LearnerTrackRepository.ts:43-44`) that upserts
  the gate row and inserts the history row; history is Postgres `LearnerTrackHistory` (`:305-314`).
  No preview data source exists; `weeklyStudyHours`, `syllabusPreference` and `goalObjective` exist
  nowhere in code or schema today.
- **Substrate nuances from Epic 27.** `LearnerTrackService` is exported from `ProgressionModule`
  (`nest/progression.module.ts:59`), not from the `progression` module barrel (`index.ts:20-21`);
  `setTrack(userId, track, source = TRACK_SOURCES.MANUAL)` defaults `source` to `"manual"`
  (`LearnerTrackService.ts:38-51`).
- **Status honesty.** 30-0 is `completed` (docs delivered 2026-12-15); 30-1…30-8 are `planned`; the 12
  owner decisions were approved 2026-12-15 (owner: "approve with the recommendation"); M1 (30-1…30-5)
  is unblocked for implementation; M2 (30-6…30-8) remains blocked on Epics 35/38 and Story 29-6 (and
  29-3/29-5 → 34 → 31 → Q11); no implementation story has started; epic close waits for M2.
- **Tooling.** Tests are Vitest (the repo is Vitest-only); DB write tests are opt-in
  (`RUN_DB_WRITE_TESTS=1`).
- **Template.** This BR follows
  [`docs/templates/epic-business-requirements-template.md`](../../templates/epic-business-requirements-template.md).
