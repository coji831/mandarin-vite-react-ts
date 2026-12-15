---
purpose: "Epic 30 business requirements — the goal-based router: three questions (objective, timeline, handwriting tolerance), an explicit not-sure option, a certification-gated syllabus preference and preview-both-loops before committing; carries MVP-03. Closed 2026-12-15 on the M1 scope: 30-0…30-5, 30-8 completed (30-2…30-4 DB-verified on the Neon dev branch 2026-12-15); 30-6 deferred → Epics 35/38, 30-7 deferred → Epic 29 (scope transfer recorded 2026-12-15)"
status: completed
last-verified: 2026-12-15
type: epic
---

# Epic 30: Goal-Based Router

## Epic Summary

**Goal:** choose a track honestly — three questions (objective, timeline, handwriting tolerance) set
`track` and a weekly study-hour target, and the learner may preview both loops before committing.

**Key Points:**

- **Closed 2026-12-15 on the M1 scope after the owner-directed scope transfer.** Epic 27 landed the
  track substrate (`PhaseGate.track`, append-only `LearnerTrackHistory`, `LEARNING_TRACKS`,
  `TRACK_SOURCES`, and `LearnerTrackService.setTrack` as the only writer, exported from
  `ProgressionModule`). Epic 28 has **no** preview content (`UI: none`:
  `docs/planning/epics/epic-28.md:97`), Epic 29 has the gate substrate but no `/learn/tone-gate` route
  yet (Story 29-6 is `planned`), and 29-3/29-5 are blocked on **34 → 31 → Q11**. **M1** (decision
  matrix, storage, API, guest semantics, wizard surface + preview seam with an honest `EmptyState`)
  landed 2026-12-15: 30-0…30-5 `completed` (30-2…30-4 DB-verified on the Neon dev branch
  2026-12-15; 30-5 `completed` 2026-12-15 after the AC9 re-slice). **Scope transfer (recorded
  2026-12-15):** the owner moved the blocked M2 scope to its natural owners so Epic 30 can close —
  Story 30.6 (preview-both-loops real sample + provider seam) → **Epics 35/38**; Story 30.7
  (post-gate flow wiring) → **Epic 29**; Story 30.8 (verification artifact) completed here for the
  M1-delivered evidence. Epic 30 is **CLOSED 2026-12-15**: AC1/AC2/AC4 verified 2026-12-15, AC3
  verified for its M1 read-only preview scope with the real-sample scope transferred.
- **`track` is written only through `LearnerTrackService.setTrack(userId, track, source)` — and the
  service defaults `source` to `"manual"`.** Epic 30 passes `TRACK_SOURCES.GOAL_ROUTER`
  (`"goal_router"`) explicitly (`GoalRouterService`), and `setTrack` rejects a `goalProfile` with any
  other source; a same-value set returns `{ changed: false }` and appends no history row (goal fields
  still upsert); `null` means "not chosen" and is never defaulted.
- **Goal state now has additive storage on `PhaseGate`.** Owner decision Q4 (approved 2026-12-15,
  option A1) landed as five nullable columns —
  `weeklyStudyHours`, `syllabusPreference`, `goalObjective`, `goalHorizon`, `handwritingTolerance`
  (`apps/backend/prisma/schema.prisma:282-286`) via hand-written migration
  `20261215120000_add_goal_router_fields`; `weeklyStudyHours` is also Epic 37's dependency
  (configurable, default 2 h — `docs/planning/epics/epic-37.md:39,44`). The migration was applied to
  the Neon **dev** branch on 2026-12-15 (`npm run db:migrate:deploy --workspace=@mandarin/backend`
  exit 0; `prisma migrate status` reports the schema up to date; `_prisma_migrations` shows
  `finished=true`, `rolled_back=false`); `information_schema` confirms all five columns nullable,
  the 6 existing `PhaseGate` rows null on every new field, `User` has no `track` column and no
  `LearnerProfile` table exists. `GET /v1/progression/phase-gate` is now documented in OpenAPI via
  the `PhaseGate` schema (`openapi.yaml:820,835,868`).
- **Preview is honest or it does not ship.** Epic 28 has no preview content and the loops (Epics
  35/38) are unbuilt. M1 renders an honest `EmptyState` via `useLoopPreviews` (both previews `null`,
  no network call), never a fabricated sample; preview is read-only (no POST, no `setTrack`); only
  the explicit confirm CTA commits. **Scope transfer (recorded 2026-12-15):** AC3's real sample of
  both loops is carried to **Epics 35 (provider contract, read-only proposed
  `GET /v1/goal-router/preview` endpoint/wiring, `standard_hsk` provider, preview step) and 38
  (`fast_casual` provider)** with Story 30.6 (`deferred`).
- **Design is resolved and the Phase 2 design gate was owner-approved 2026-12-15.** `wizard`
  archetype (`focus`, measure `wizard` 720px), route `/learn/goal-router` (owner-approved Q7,
  2026-12-15; separate settings card deferred), 18 registry components in the approved pool (M1
  renders 12; the summary/handoff cards use `Box variant="card"` because spine `Card` has no
  children slot), `ProgressBar` + step-position text instead of spine `Stepper`, shared-component
  stories only (no page/feature story), `provenance: none`. The router is not guarded;
  `RequireToneGateGuard` stays on track-specific study queues (Epics 35/38).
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

**Status:** **Completed — 2026-12-15 (Closed on the M1 scope after the owner-directed scope
transfer).** Slice 0 (Story 30.0: docs pack, design spec, premise corrections) completed 2026-12-15;
12 owner decisions approved 2026-12-15; Phase 2 design gate owner-approved 2026-12-15; M1
(30-0…30-5) implementation landed 2026-12-15 — 30-0…30-5 `completed` (30-2 migration apply/row
check and 30-3/30-4 DB integration tests verified against the Neon dev branch 2026-12-15; 30-5
`completed` 2026-12-15 after the AC9 re-slice). **Scope transfer (recorded 2026-12-15):** 30-6
(preview-both-loops real sample + provider seam) → **Epics 35/38**; 30-7 (post-gate flow wiring) →
**Epic 29**; both `status: deferred` with ACs unticked and recorded in the receiving epics' `##
Incoming from Epic 30 (recorded 2026-12-15)` sections; 30-8 completed here for the M1 evidence.
AC1/AC2/AC4 verified 2026-12-15; AC3 verified for its M1 read-only preview scope with the
real-sample scope transferred.

**Preserved history (2026-12-15, earlier on the same day):** "In Progress — M2 (30-6…30-8) remains
blocked on Epics 35/38 and Story 29-6 (→ 29-3/29-5 → 34 → 31 → Q11). Phase 5 close-readiness
(2026-12-15, HEAD `5e98b7cd`): NOT CLOSED — 30-6…30-8 blocked on Epics 35/38 preview providers and
Story 29-6; Epic AC3 M2-gated and 30-6…30-8 unbuilt. Tier 2 gates green except two pre-existing
reds (`check:load` Gate 17 and the `design-audit` full baseline 271/394/665, KF-006; zero
goal-router findings)." The Phase 5 surface audit and gate table are recorded in the
[implementation README](../../issue-implementation/epic-30-goal-based-router/README.md#phase-5-close--blocked-2026-12-15);
the close record is in the same README's `## Epic close — 2026-12-15`.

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

**Measured tree (2026-12-15, after M1 landed).** `apps/backend/src/modules/` has **17** modules
(audio, auth, characters, chengyu, foundations, **goal-router**, grammar, health, mnemonics,
phonetic-clusters, progression, quiz, radicals, readers, review, tone-gate, words).
`apps/frontend/src/features/` has **16** features (auth, character-hub, chengyu, dashboard,
foundations, **goal-router**, grammar, lexical-hub, library, phonetic-clusters, progress, quiz,
radicals, readers, review, word-hub). Prisma `PhaseGate`
(`apps/backend/prisma/schema.prisma:273-307`) carries `track String?` (`:279`), the five goal-router
columns `weeklyStudyHours` (`:282`), `syllabusPreference` (`:283`), `goalObjective` (`:284`),
`goalHorizon` (`:285`), `handwritingTolerance` (`:286`), `toneGatePassed` (`:290`) and
`toneGatePassedAt` (`:291`); `LearnerTrackHistory` is at `:312-321`.
`packages/shared-constants/src/learning-tracks.js` defines `LEARNING_TRACKS` (`:12-15`),
`TRACK_SOURCES` (`:21-25`) and `isLearningTrack` (`:34-36`).
`packages/shared-constants/src/goal-router.js` defines the pure decision matrix (exported from the
package barrel); the shared `PhaseGate` type (`packages/shared-types/src/index.ts`) has typed
`LearningTrack` plus the optional goal fields. `ROUTE_PATTERNS`
(`packages/shared-constants/src/index.js`) declares
`progressionPhaseGate: "/v1/progression/phase-gate"` (`:19`),
`toneGateDrills: "/v1/tone-gate/drills"` (`:36`),
`toneGateStatus: "/v1/tone-gate/status"` (`:37`) and
`goalRouterDecisions: "/v1/goal-router/decisions"` (`:38`) — no preview route. The frontend route
constants (`apps/frontend/src/shared/constants/paths.ts`) include `learn_goal_router`
(`:32`, exported `:56`) — no tone-gate or onboarding constant.
`.github/page-inventory.json` has **21** entries (**19** conforms, 2 existing diverges: `/learn`,
`/learn/basic`) with **2** wizard entries (`/learn/foundations` and `/learn/goal-router`,
`GoalRouterPage`, `wizard`/`focus`, `conforms`). `.github/component-registry.json` lists **46**
components (39 shared); the 18 named in the design-gate pool are all present.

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
`/learn/tone-gate` (the M1 surface renders no gate link; post-gate wiring — Story 30.7 — was moved
to Epic 29 on 2026-12-15, recorded in `epic-29.md` `## Incoming from Epic 30 (recorded
2026-12-15)`), and `RequireToneGateGuard` applies to study queues only (see Epics 35/38
`Incoming from Epic 29`, recorded 2026-12-14). Guarding the router would widen that lock and couple
Epic 30 to the blocked 34 → 31 → Q11 chain. Owner decision Q10 approved 2026-12-15 (option C1): UX
sequencing only (gate → router → loops), no guard on the router (verified in M1); the post-gate
wiring (formerly Story 30.7) now lives in Epic 29.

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
- **Slice 1 — M1 Router engine, commit path and wizard surface (landed 2026-12-15 — Q8 approved
  2026-12-15; green on Epic 27's substrate):** 30.1 (`completed` — decision matrix, shared constants
  and types + exhaustive 36-row table test; `610cd825`), 30.2 (`completed` — storage migration,
  shared type, OpenAPI; Q4 approved 2026-12-15, option A1; `7c769956`; migration applied to the
  Neon dev branch 2026-12-15, columns/rows verified), 30.3 (`completed` — goal-router backend API
  through `LearnerTrackService.setTrack(..., "goal_router")`; `49989efd`, fix `ed7210bd`; opt-in DB
  integration test passed 4/4 on the Neon dev branch 2026-12-15), 30.4 (`completed` — guest and
  session-boundary semantics; Q5 approved 2026-12-15, option (a); `e4a73209`, fix `b00fa4d5`; AC4
  DB evidence verified on the Neon dev branch 2026-12-15), 30.5 (`completed` — goal-router wizard
  surface at `/learn/goal-router`; `1c384706`, fix `f5582d20`; design gate owner-approved
  2026-12-15; AC1–AC9 verified 2026-12-15 after the AC9 re-slice — the M2 preview real sample and
  `/learn/tone-gate` link are owned by 30.6 and 30.7).
- **Slice 2 — M2 scope transferred 2026-12-15 (verification completed in Epic 30):** 30.6
  (`deferred` — moved to **Epics 35/38** (recorded 2026-12-15): Epic 35 owns the `LoopPreview`
  provider contract, the read-only proposed `GET /v1/goal-router/preview` endpoint/wiring, the
  `standard_hsk` provider and the preview step consuming real providers; Epic 38 owns the
  `fast_casual` provider; ACs unticked with a pointer), 30.7 (`deferred` — moved to **Epic 29**
  (recorded 2026-12-15): gate pass CTA ↔ router link, `GET /v1/tone-gate/status` read, no router
  guard, no redirect loops; blocked on Story 29-6 and 29-3/29-5 → 34 → 31 → Q11; ACs unticked with
  a pointer), 30.8 (`completed` 2026-12-15 — the Epic 30 verification artifact for the M1-delivered
  evidence; ACs re-scoped 2026-12-15; the real-provider preview evidence is carried to Epics 35/38).
  M2 remains blocked in the receiving epics (Q8 approved 2026-12-15: M1 30-1…30-5 landed, M2
  blocked); Epic 30 closed 2026-12-15 on the M1 scope.

Stories build in dependency order: 30.1 → 30.2 → 30.3 → 30.4 → 30.5 → 30.8; 30.6 and 30.7 were
moved to Epics 35/38 and Epic 29 on 2026-12-15. Story statuses are set from the tree: 30-0…30-5 and
30-8 `completed`; 30-6 and 30-7 `deferred` (moved).

**Re-slice note (2026-12-15) and planning lesson.** Story 30.5's AC9 originally bundled M2 work that
cannot be completed in that story (blocked on Epics 35/38 and Story 29-6) even though those
additions were already owned by successor stories. Per owner direction (2026-12-15) the M2
additions stay in the stories that own them — 30.6 AC3 (real preview sample of both loops from the
providers; null provider → honest `EmptyState`) and 30.7 AC1/AC3 (router links to
`/learn/tone-gate` when unpassed; no guard) — and 30.5 AC9 was refined to its verified M1-scope
guarantee (the router is not guarded and no `/learn/tone-gate` link is rendered in M1) and ticked;
30-5 is `completed`. Planning lesson recorded: a story AC must not bundle blocked work already
owned by successor stories — move it to the owner story.

## Acceptance Criteria

Epic-level acceptance criteria, mapped to stories and verifiers. AC boxes are never pre-ticked; tick
only when verified against shipped code.

- [x] AC1 — Each path through the three questions produces exactly one of the two tracks,
      deterministically (36-row table test: 3 objectives × 4 horizons × 3 handwriting tolerance over
      the decision matrix; 30 `standard_hsk`, 6 `fast_casual`; the server recomputes and validates).
      _Verify: Vitest table test + API validation tests. Mapped: 30.1, 30.3, 30.5, 30.8._
      **2026-12-15:** verified — shared-constants suite (5 files / 42 tests passed) asserts all 36
      rows (30/6); `GoalRouterService` + controller tests verify server recompute/validation; RTL
      tests verify display/commit.
- [x] AC2 — "Not sure" routes to Standard HSK, is labelled as changeable, and writes that intent to the
      record (`goalObjective = "not_sure"` — field name approved Q11, 2026-12-15) with
      `LearnerTrackHistory.source = "goal_router"`. _Verify: table test + DB integration test (opt-in
      `RUN_DB_WRITE_TESTS=1`) + rendered copy. Mapped: 30.1, 30.2, 30.3, 30.5, 30.8._
      **2026-12-15:** verified — table test, service unit test (`goalObjective: "not_sure"`,
      `track: "standard_hsk"`) and rendered copy verified; the DB integration test
      (`tests/integration/goal-router.test.ts`, `RUN_DB_WRITE_TESTS=1`) passed 4/4 on the Neon dev
      branch 2026-12-15, proving the "not sure" write stores `goalObjective: "not_sure"`,
      `track: "standard_hsk"` and a `LearnerTrackHistory` row with `source = "goal_router"`.
- [x] AC3 — Preview mode is read-only and returns without writing `track` (honest `EmptyState` via
      the `useLoopPreviews` seam in M1; no POST, no storage write). The real sample of both loops is
      carried to Epics 35 (Standard provider + preview endpoint/wiring) and 38 (Fast Casual
      provider) — scope transferred 2026-12-15. _(Original text: "Preview mode renders a real sample
      of both loops and returns without writing `track`. M2-gated on Epics 35/38 preview
      providers.")_ _Verify: RTL test (no decision POST, no storage write) + hook test (both
      previews `null`, no network call) + commit test (one POST, one `goal_router` history row).
      Mapped: 30.5, 30.8; 30.6 deferred → Epics 35/38._ **2026-12-15:** verified for the M1 scope —
      RTL "renders the computed summary and honest EmptyState with no write on preview/back paths"
      (no decision POST, no storage write); `useLoopPreviews.test.ts` (both `null`, no network
      call); honest `EmptyState`; commit → one POST + one `goal_router` history row. The
      real-provider preview-does-not-commit evidence was moved to Epics 35/38 with Story 30.6
      (recorded 2026-12-15).
- [x] AC4 — The chosen track survives a session boundary, and the choice appears in the switch history.
      Asserted for registered learners (`LearnerTrackHistory` row with `source = "goal_router"`,
      `previousTrack = null`); guest evidence is session-local only (owner-approved Q5,
      2026-12-15). _Verify:
      DB integration test + the `GET /v1/progression/phase-gate` / `usePhaseGate` read path. Mapped:
      30.2, 30.3, 30.4, 30.5, 30.8._ **2026-12-15:** verified — the DB integration tests passed 4/4
      (`goal-router.test.ts`) and 1/1 (`learner-track.test.ts`) on the Neon dev branch 2026-12-15
      (first choice appends a `LearnerTrackHistory` row with `source = "goal_router"`,
      `previousTrack = null`; a repeat no-ops; a real switch appends a second row);
      `quiz-progression-parity.test.ts -t "progression"` passed 41/41 including the authed
      `GET /v1/progression/phase-gate` full-row read; an app-level read after a goal-router commit
      returned `track=standard_hsk`, `weeklyStudyHours=5`, `syllabusPreference="2025"`,
      `goalObjective="certification"`, `goalHorizon="3_to_6m"`, `handwritingTolerance="some"`,
      history rows 1; synthetic rows were removed in cleanup (final audit 0 synthetic rows, 6 total
      `PhaseGate` rows, 0 non-null goal fields); single-fetch read path and guest session-local
      persistence verified by frontend tests.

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
    shared module (`packages/shared-constants/src/goal-router.js` + `index.d.ts`) with option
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
  - Implications: M1 shows an honest `EmptyState` via the `useLoopPreviews` null seam; the real
    preview sample is carried to Epics 35/38 (Story 30.6 moved, 2026-12-15).

- Decision: **Router ↔ tone-gate ordering — UX sequencing only, no guard on the router (C1,
  APPROVED 2026-12-15, owner approved the recommended default — Q10).**
  - Rationale: BM-3's lock applies to track-specific study queues only (`business-model.md:147`);
    guarding the router would widen the lock and couple Epic 30 to the blocked 34 → 31 → Q11 chain.
  - Alternatives considered: C2 guard/redirect the router on `toneGatePassed` (couples to 29-3/29-5 and
    the missing 29-6 route), C3 merge gate and router into one wizard (violates the owner-approved
    ownership boundary: 29 = `/learn/tone-gate`, 30 = goal router).
  - Implications: post-gate wiring (gate pass CTA → router; router result → `/learn/tone-gate`) is
    Story 30.7 — moved to Epic 29 (recorded 2026-12-15), blocked on Story 29-6.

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
  - Implications: no new component, no spine change, no local component registration (M1 renders 12
    of the 18 approved components; the summary/handoff cards use `Box variant="card"` because spine
    `Card` has no children slot); a separate `/settings` card for syllabus/hours is deferred
    (owner-approved Q7, 2026-12-15: re-run the router for now).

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
   **Completed 2026-12-15 (`610cd825`) — shared constants 5 files / 42 tests passed; shared types
   narrowed to closed unions in fix `ed7210bd` (2026-12-15).**
3. M1 — storage migration, shared type and OpenAPI for the phase-gate payload + proposed goal-router
   endpoints (Story 30.2). **Completed 2026-12-15 (`7c769956`) — schema, hand-written migration,
   OpenAPI `PhaseGate` schema and contract tests landed; migration applied to the Neon dev branch
   2026-12-15 (`prisma migrate deploy` exit 0, status up to date, columns nullable, 6/6 existing rows
   null).**
4. M1 — goal-router backend API calling `LearnerTrackService.setTrack(userId, track, "goal_router")`
   as the sole writer (single transaction, history row, same-value no-op) (Story 30.3). **Completed
   2026-12-15 (`49989efd`, fix `ed7210bd`) — module + `POST /v1/goal-router/decisions` landed; fix
   removed dead `GoalAnswerDto` and tightened `GoalProfile` / shared unions; shared-types tsc,
   backend typecheck/lint and backend unit 84 files / 861 tests passed; opt-in DB integration test
   passed 4/4 on the Neon dev branch 2026-12-15 (`RUN_DB_WRITE_TESTS=1`).**
5. M1 — guest and session-boundary semantics: session-local guest choice + sign-in handoff; registered
   read path via `GET /v1/progression/phase-gate` (Story 30.4). **Completed 2026-12-15 (`e4a73209`,
   fix `b00fa4d5`) — storage/handoff/read-path tests pass (targeted 8 files / 53 tests; frontend 169
   files / 1274 tests); handoff gated on matching draft, key cleared after any successful server
   write, auth return path kept; AC4 DB evidence verified on the Neon dev branch 2026-12-15
   (`goal-router.test.ts` 4/4; `learner-track.test.ts` 1/1; `quiz-progression-parity.test.ts -t
"progression"` 41/41; app-level read returned track + goal fields; cleanup audit 0 synthetic
   rows).**
6. M1 — goal-router wizard surface at `/learn/goal-router` (four steps, `Step N of 4`, "not sure"
   option, certification-gated syllabus field, confirm/commit; preview step wired to a provider seam
   with an honest `EmptyState`; page-inventory entry when the route lands) (Story 30.5). **Completed
   2026-12-15 (`1c384706`, fix `f5582d20`) — wizard surface landed; barrel trimmed and hook
   tests added; design gate owner-approved 2026-12-15; AC1–AC8 verified; AC9 re-sliced 2026-12-15
   to the verified M1-scope guarantee (no guard, no `/learn/tone-gate` link) and ticked — the M2
   preview real sample and post-gate link are owned by 30.6 and 30.7; browser capture pending
   Story 30.8.**
7. M2 — preview-both-loops provider seam + real sample of both loops (Story 30.6). **Deferred —
   moved to Epics 35/38 (recorded 2026-12-15): Epic 35 owns the `LoopPreview` contract, the
   read-only proposed `GET /v1/goal-router/preview` endpoint/wiring, the `standard_hsk` provider and
   the preview step; Epic 38 owns the `fast_casual` provider.**
8. M2 — post-gate flow wiring (router link to `/learn/tone-gate`, gate pass → router; no guard on the
   router) (Story 30.7). **Deferred — moved to Epic 29 (recorded 2026-12-15): blocked on Story 29-6
   (and 29-3/29-5 → 34 → 31 → Q11).**
9. M2 — verification artifact: full 36-row matrix, preview-does-not-commit, session/history, not-sure
   intent, guest and a11y/RTL evidence (Story 30.8). **Completed 2026-12-15 for the M1-delivered
   evidence (ACs re-scoped 2026-12-15; real-provider preview evidence moved to Epics 35/38) —
   [verification-artifact record](../../issue-implementation/epic-30-goal-based-router/story-30-8-epic-30-verification-artifact.md).**

**Scope transfer (recorded 2026-12-15) — Epic 30 closed on its M1 scope.** Owner instruction
(2026-12-15): "move the scope to a better home (other epic), so we can close epic 30". 30-6 →
Epics 35/38; 30-7 → Epic 29; 30-8 completed here. The moved scope and AC summaries are recorded in
`## Incoming from Epic 30 (recorded 2026-12-15)` in `docs/planning/epics/epic-35.md`,
`epic-38.md` and `epic-29.md`, and cross-referenced in the Story 29.6 BR + impl docs. In this pack:
30-6 and 30-7 are `status: deferred` with ACs unticked; 30-8 is `completed` with ACs ticked.

**Epic close record (2026-12-15).** Epic 30 closed 2026-12-15: all 4 ACs verified for the delivered
scope (AC1/AC2/AC4 2026-12-15; AC3 M1 read-only preview verified + real-sample scope transferred);
30-0…30-5 and 30-8 completed; 30-6/30-7 deferred/moved; Tier 2 gates recorded (green except
pre-existing reds KF-006 `design-audit` full baseline and KF-009 `check:load` Gate 17); the
design-gate post-implementation browser capture of `/learn/goal-router` was **not captured** —
recorded as a known limitation/close note (no capture claimed). The earlier dated Phase 5 "NOT
CLOSED" record is preserved above as history.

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
  - Mitigation: 30.5 wires the provider seam and renders an honest `EmptyState`; no fabricated
    preview; **scope transfer (recorded 2026-12-15):** the real preview sample (Story 30.6) moved to
    Epics 35/38; Epic 30 AC3 closed for its M1 read-only preview scope.
  - Rollback: none needed — the seam returns null until a provider exists.

- Risk: **fake-preview temptation** (a static "sample session" built inside Epic 30) — Severity: High
  - Mitigation: the design spec's preview contract forbids synthesizing loop composition; band and
    composition truth belongs to Epics 35/38; the verification artifact records only measured
    evidence (M1 read-only preview; the real sample is Epics 35/38's).
  - Rollback: if a band-only summary is ever wanted it must be labelled a summary, not AC3 (B3, not
    chosen — Q9 approved 2026-12-15: option B1).

- Risk: **router/gate ordering couples Epic 30 to the blocked chain** (34 → 31 → Q11) and widens
  BM-3's narrow lock — Severity: High
  - Mitigation: UX sequencing only; no guard on `/learn/goal-router`; `RequireToneGateGuard` stays on
    track-specific study queues (Epics 35/38); the wiring (Story 30.7) was moved to Epic 29
    (recorded 2026-12-15).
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
- **No invented endpoints.** `ROUTE_PATTERNS` (`packages/shared-constants/src/index.js`) declares
  `progressionPhaseGate: "/v1/progression/phase-gate"` (`:19`, GET `@Get("phase-gate")` at
  `progression-nest.controller.ts:147` and PUT `@Put("phase-gate")` at `:202`),
  `toneGateDrills: "/v1/tone-gate/drills"` (`:36`, GET),
  `toneGateStatus: "/v1/tone-gate/status"` (`:37`, GET) and
  `goalRouterDecisions: "/v1/goal-router/decisions"` (`:38`, POST, `RequireAuthGuard`, implemented in
  `apps/backend/src/modules/goal-router/` — 30.3). `GET /v1/goal-router/preview` remains **proposed**
  (M2, 30.6; not implemented, not in `ROUTE_PATTERNS`).
  `apps/backend/src/modules/` has **17** modules including `goal-router` (see the measured tree
  above).
- **Data source.** `track`, the five goal columns and history are Postgres on Prisma `PhaseGate`
  (`apps/backend/prisma/schema.prisma:279,282-286`) and `LearnerTrackHistory` (`:312-321`), written
  only via `LearnerTrackRepository.setTrack` — one `prisma.$transaction`
  (`apps/backend/src/modules/progression/repositories/LearnerTrackRepository.ts:65`) that upserts the
  gate row (track + goal fields) and inserts the history row; `track` stays written only through
  `LearnerTrackService.setTrack(..., TRACK_SOURCES.GOAL_ROUTER, goalProfile)`. Verified against the
  Neon dev branch 2026-12-15 (migration columns + integration tests + app-level read). Guest choice
  is browser
  `localStorage` key `pinyinpal.goalRouter.v1` only (`apps/frontend/src/features/goal-router/services/goalRouterStorage.ts`).
  No preview data source exists (M1 `useLoopPreviews` returns both previews as `null`).
- **Substrate nuances from Epic 27.** `LearnerTrackService` is exported from `ProgressionModule`
  (`nest/progression.module.ts:59`) and from the `progression` module barrel
  (`apps/backend/src/modules/progression/index.ts:24-25`, added in 30.3);
  `setTrack(userId, track, source = TRACK_SOURCES.MANUAL, goalProfile?)` defaults `source` to
  `"manual"` (`LearnerTrackService.ts:42`) and rejects a `goalProfile` with a non-`goal_router`
  source (`:54-55`).
- **Status honesty.** 30-0…30-5 are `completed` (30-2 migration apply/row check and 30-3/30-4 DB
  integration tests verified against the Neon dev branch 2026-12-15); 30-5 is `completed` 2026-12-15
  after the AC9 re-slice; 30-8 is `completed` 2026-12-15 for the M1-delivered evidence; 30-6 and
  30-7 are `deferred` — moved to Epics 35/38 and Epic 29 (recorded 2026-12-15). Epic 30 is
  **CLOSED 2026-12-15** on the M1 scope (AC1/AC2/AC4 verified; AC3 verified for its M1 read-only
  preview scope with the real-sample scope transferred; design-gate browser capture not captured —
  recorded as a known limitation). **_Preserved history (2026-12-15, earlier on the same day):_**
  "30-6…30-8 are `planned` (M2 blocked on Epics 35/38 and Story 29-6; and 29-3/29-5 → 34 → 31 →
  Q11). Epic 30 is NOT CLOSED (AC3 M2-gated; 30-6…30-8 unbuilt)." The 12 owner decisions were approved
  2026-12-15 (owner: "approve with the recommendation"); the Phase 2 design gate was owner-approved
  2026-12-15. The M1 implementation review was REJECTED with 9 findings (1 HIGH, 2 MEDIUM, 6 LOW),
  all resolved in the same-day fix commits `ed7210bd`, `b00fa4d5`, `f5582d20`, with docs fix
  `f48affb7`; the M1 fix re-review returned **APPROVED** (9/9 prior findings PASS, 0 HIGH,
  0 MEDIUM, 2 new LOW — one doc wording fixed in the docs follow-up commit, one optional
  `GuestGoalChoice.syllabusPreference` typing note carried forward). See the
  [implementation README](../../issue-implementation/epic-30-goal-based-router/README.md)
  `## Code Review Outcome`. **Epic close (2026-12-15):** closed on the M1 scope after the
  owner-directed scope transfer (30-6 → Epics 35/38; 30-7 → Epic 29; 30-8 completed); see the
  implementation README `## Epic close — 2026-12-15`.
- **M1 verification record (reported by engineers after the 2026-12-15 fix pass).** Shared constants
  5 files / 42 tests passed; shared-types tsc passed; backend typecheck/lint passed; backend full
  unit 84 files / 861 tests passed; frontend targeted tests 8 files / 53 tests passed; frontend full
  suite 169 files / 1274 tests passed; frontend build passed; eslint on touched files reported 0;
  `format:check` passed; `design:lint` passed (0 findings); `design-audit:foundation` PASS;
  `design-audit` full run 271 errors / 394 warnings / 665 findings identical to the pre-existing
  baseline (no goal-router findings; pre-existing `GuestUpsell` heading warning at line 45);
  `check:page-inventory` PASS (21 entries, 19 conforms, 2 existing diverges);
  `check:module-boundaries` PASS; `check:registry-stories` PASS (39 shared components).
  **DB verification completed 2026-12-15 on the Neon dev branch** (see the DB verification record
  below). **Skipped honestly at M1:** `test-storybook` not run (shared component `GuestUpsell` changed in
  `b00fa4d5` — optional `state` prop + registry description — while no shared story file changed);
  design-gate post-implementation browser capture of `/learn/goal-router` remains pending for
  Story 30.8. **Tier 2 (2026-12-15, HEAD `5e98b7cd`)** ran `test-storybook`: exit 0 — 40 files / 158
  tests.
- **Phase 5 close-readiness record (2026-12-15, HEAD `5e98b7cd`).** Tier 2 gates green except
  `check:load` (Gate 17: skill `quality-gates-tier-2` 8,440 B over its 6,700 B budget — pre-existing,
  recorded Epic 29) and `design-audit` full (exit 1 — 271 errors / 394 warnings / 665 findings, the
  pre-existing KF-006 baseline; zero goal-router findings); Tier 2 evidence: `test:full` exit 0
  (frontend 169 files / 1274 tests, backend 84 files / 861 tests — 253 files / 2135),
  `test-storybook` exit 0 (40 files / 158 tests), build exit 0, all doc/design/parity checks
  exit 0. Practice extracted to
  [Single-Source Decision Matrix](../../knowledge-base/practices/single-source-decision-matrix.md);
  Phase 5 surface audit fixed guide drift (`docs/guides/getting-started/project-overview.md`,
  `docs/guides/setup/backend-development.md`, `docs/guides/conventions/frontend.md`,
  `docs/guides/design/page-archetypes.md` wizard mapping, `apps/backend/docs/design.md` module count);
  carry-forward recorded in `## Incoming from Epic 30 (recorded 2026-12-15)` in `epic-35.md`,
  `epic-38.md`, `epic-40.md`, `epic-41.md` and `epic-37.md`. **At that pass: NOT CLOSED** — see the
  implementation README `## Phase 5 close — blocked (2026-12-15)` (preserved history). **Later on
  2026-12-15:** owner-directed scope transfer (30-6 → Epics 35/38, 30-7 → Epic 29; 30-8 completed for
  the M1 scope) → **Epic 30 CLOSED 2026-12-15**; see the implementation README `## Epic close —
2026-12-15`.
- **M1 DB verification record (2026-12-15, Neon dev branch).** Target confirmed as the Neon dev
  branch (PostgreSQL `neondb`, dev per `docs/guides/operations/secret-inventory.md`; never
  production). `prisma migrate status` initially reported 1 pending migration
  (`20261215120000_add_goal_router_fields`); `npm run db:migrate:deploy --workspace=@mandarin/backend`
  exited 0 and a status re-run reported "Database schema is up to date!"; `_prisma_migrations` shows
  the migration `finished=true`, `rolled_back=false`. `information_schema` verified the five
  `PhaseGate` columns nullable (integer `weeklyStudyHours`; text `syllabusPreference`,
  `goalObjective`, `goalHorizon`, `handwritingTolerance`), `track` unchanged, all 6 existing
  `PhaseGate` rows null on the new fields, no `User.track` and no `LearnerProfile` table.
  Integration tests with `RUN_DB_WRITE_TESTS=1`: `tests/integration/goal-router.test.ts` 1 file /
  4 tests passed; `tests/integration/learner-track.test.ts` 1 file / 1 test passed;
  `tests/integration/nest/quiz-progression-parity.test.ts -t "progression"` 1 file / 41 tests passed
  (includes the authed `GET /v1/progression/phase-gate` full-row read). App-level read after a
  goal-router commit returned `track=standard_hsk`, `weeklyStudyHours=5`,
  `syllabusPreference="2025"`, `goalObjective="certification"`, `goalHorizon="3_to_6m"`,
  `handwritingTolerance="some"`, history rows 1. Cleanup: synthetic users removed by the tests/read
  check; final audit 0 synthetic rows, total `PhaseGate` rows back to 6, non-null goal fields 0.
  DB-verified ACs: 30-2 AC1/AC2; 30-3 AC3; 30-4 AC4.
- **Tooling.** Tests are Vitest (the repo is Vitest-only); DB write tests are opt-in
  (`RUN_DB_WRITE_TESTS=1`).
- **Template.** This BR follows
  [`docs/templates/epic-business-requirements-template.md`](../../templates/epic-business-requirements-template.md).
