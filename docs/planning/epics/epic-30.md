---
purpose: "Goal-based router — three questions that set the track; closed 2026-12-15 on M1 scope (real loop preview moved to Epics 35/38; post-gate wiring moved to Epic 29). Carries MVP-03."
status: ratified
last-verified: 2026-12-16
type: planning
epic-status: completed
dependencies: [27]
---

# Epic 30 — Goal-Based Router _(Sprint 1-2, Foundation)_

> **Premise corrections applied 2026-12-15 — M1 implementable now, M2 blocked; design resolved.**
> Twelve stale or measured-false premises were corrected against the tree on 2026-12-15: spine
> `Stepper` → `ProgressBar` + step-position text (wizard archetype §13); "Storybook-first wizard" →
> shared-component stories only; Epic 28 carries **no** preview content (Epics 35/38 own the real
> preview; AC3 is M2-gated); the HSK editions are the modelled `HSK_SYLLABUSES` values (`"2025"`
> default, `"2021-draft"`), not "HSK 2.0 / 3.0"; `weeklyStudyHours` needs a new additive field + API;
> `setTrack` defaults `source` to `"manual"`, so this epic must pass `TRACK_SOURCES.GOAL_ROUTER`;
> "changeable later" vs Epic 41's unidirectional bridge is recorded as an owner decision (Q6,
> approved 2026-12-15); the `Incoming from Epic 29` section is added. The design brief, the 12-row
> correction table and the 12 owner-approved decisions (2026-12-15) are in the
> [design spec](../../issue-implementation/epic-30-goal-based-router/design-spec.md). BR pack:
> [business requirements](../../business-requirements/epic-30-goal-based-router/README.md) ·
> [implementation spec](../../issue-implementation/epic-30-goal-based-router/README.md).

> **Scope transfer (recorded 2026-12-15) — Epic 30 closes on its M1 scope.** Owner-directed: the
> blocked M2 scope moves to its natural owners so Epic 30 can close. Story 30.6 (preview-both-loops
> real sample + provider seam) → **Epics 35 & 38** (Epic 35: the `LoopPreview` provider contract,
> the read-only proposed `GET /v1/goal-router/preview` endpoint/wiring, the `standard_hsk` provider,
> and the goal-router preview step consuming real providers; Epic 38: the `fast_casual` provider
> against the same contract). Story 30.7 (post-gate flow wiring) → **Epic 29** (owner-approved Q10
> C1 — UX sequencing only, no router guard). Story 30.8 completes here for the M1-delivered evidence
> (the real-provider preview evidence is carried to Epics 35/38). AC3 is reworded below; the
> original text is kept visible. Both moved stories are `status: deferred` in the BR/implementation
> pack with their ACs unticked. See `## Scope transfer (recorded 2026-12-15)`.

**Goal:** choose a track honestly. Three questions — objective, timeline, handwriting tolerance — set
`track` and a weekly study-hour target, and the learner may preview both loops before committing,
because the pack's own evidence base cannot say which track a given learner needs on day one.

**Carries:** MVP-03.

**Boundary — IN:**

- **Wizard, three question steps + a preview/confirm step (`Step N of 4`):** primary objective
  (certification/academic vs travel/family/everyday); target horizon; handwriting tolerance. Plus an
  explicit **"not sure — start Standard HSK, changeable later"** option, per the pack's **UI-FIX-01**
  (definition source: Stage 3 usability audit — hub archive
  `_archive/pinyinpal-vision/research/Stage 3 UX_UI Design_ Usability Testing & Heuristic Audit Report (v1 MVP).docx`:
  the third option reads **"Not sure yet — use HSK 3.0 default, changeable later"**; bound here to
  AC2, recorded 2026-12-16).
- **Syllabus preference** surfaced only when certification is chosen; default `"2025"` (HSK 3.0).
  Only values from `HSK_SYLLABUSES` (`packages/shared-constants/src/hsk-word-counts.js:19-24`) may
  be offered. **HSK 2.0 is not modelled** in the tree and must not be presented as a selectable
  option — owner decision Q3 approved 2026-12-15 (option (a)): show/default `"2025"` (HSK 3.0) only,
  never an unmodelled "HSK 2.0" choice. Per-learner storage is new
  (the `HSK_SYLLABUS` flag is environment-only at backend module load,
  `apps/backend/src/config/hsk.ts:12-20`); Epic 46 consumes the per-learner preference, not the env
  flag.
- **Preview both loops** — a short, honest sample of each pacing before the commitment, because the
  shapes are inferences and the learner is the cheapest test of them. In the M1 scope the preview
  step renders an honest no-content state (`EmptyState` via the `useLoopPreviews` seam), never a
  fabricated sample; preview is read-only — only the explicit confirm CTA commits. **Scope transfer
  (recorded 2026-12-15):** the real sample of both loops from providers is carried to **Epics 35
  (Standard provider + preview endpoint/wiring) and 38 (Fast Casual provider)**, with Story 30.6
  (`deferred`). Epic 28 has no preview content; the loops are unbuilt. **Trade-off copy (MVP-03;
  F-04, recorded 2026-12-16):** the wizard's preview/confirm step states what each path costs in
  time — Standard HSK ≈ **12–24 months** to balanced literacy versus Fast Casual ≈ **4–8 months** to
  spoken survival. The copy is independent of the preview state: in M1 the preview is the honest
  `EmptyState` above.
- **Writes** `track` and `weeklyStudyHours`; the switch history starts here. `weeklyStudyHours` has
  no storage or API today — it requires a new additive field and API. `track` is written only
  through `LearnerTrackService.setTrack(userId, track, TRACK_SOURCES.GOAL_ROUTER)` (the service
  defaults `source` to `"manual"`, so the router must pass `"goal_router"`;
  `LearnerTrackService.ts:42-62`, default source `:45`); `LearnerTrackHistory` already exists from Epic 27, so the switch
  history _starts_ with this epic's first write. `GET /v1/progression/phase-gate` already returns
  `track`, now documented in Story 30-2 as the `PhaseGate` schema
  (`apps/backend/src/shared/docs/openapi.yaml:141`, GET/PUT refs `:835`/`:868`, path `:820`; the
  pre-M1 baseline was a bare `type: object` at `:637-638`, now the `/v1/auth/logout` schema).
- **Changeable later**: the router is the first switch, not a permanent verdict. **Owner decision
  Q6 — APPROVED (2026-12-15, owner approved the recommended default):** Epic 41's bridge is
  unidirectional in v1 (Fast Casual → Standard HSK; the reverse is the post-v1 reverse bridge,
  EXP-02 — `docs/planning/epics/epic-41.md:14`), and Story 27-3 BR rule 4 leaves "whether returning
  to `fast_casual` is offered" to Epic 30. Approved: the router re-run is allowed either way at
  record level; Fast Casual → Standard routes through Epic 41's bridge when available; the reverse
  bridge remains post-v1 EXP-02.

**Boundary — NON-GOALS (OUT):** diagnostic placement tests for returning learners (post-v1, pack
Mid-Size); adaptive profiling; any recommendation engine (there is none in v1 — see 40).

**Rough AC (5):**

1. Each path through the three questions produces exactly one of the two tracks, deterministically
   (table test over the decision matrix; 36 paths: 3 objectives × 4 horizons × 3 handwriting values —
   30 `standard_hsk`, 6 `fast_casual`; the server recomputes and validates).
2. "Not sure" routes to Standard HSK, is labelled as changeable, and writes that intent to the record
   (`goalObjective = "not_sure"` — field name approved Q11, 2026-12-15 — with
   `source = "goal_router"`).
3. Preview mode is read-only and returns without writing `track` (honest `EmptyState` via the
   `useLoopPreviews` seam in M1; no POST, no storage write). The real sample of both loops is carried
   to Epics 35 (Standard provider + preview endpoint/wiring) and 38 (Fast Casual provider) — scope
   transferred 2026-12-15. _(Original text, preserved for history: "Preview mode renders a real
   sample of both loops and returns without writing `track`." — **M2-gated on Epics 35/38 preview
   providers** — no preview content source exists today; the honest interim state is no fabricated
   preview. Preview-does-not-commit = read-only GET (no POST, no `setTrack`, no history row) +
   explicit commit boundary.)_
4. The chosen track survives a session boundary, and the choice appears in the switch history.
   Asserted for registered learners (`LearnerTrackHistory` row with `source = "goal_router"`,
   `previousTrack = null`); guest evidence is session-local only (owner-approved Q5, 2026-12-15).
5. **UI-FIX-01 and the trade-off copy:** the "not sure" option reads "Not sure yet — use HSK 3.0
   default, changeable later" (UI-FIX-01, bound to AC2), and the preview/confirm step renders the
   router's trade-off copy — "Standard HSK 12–24 months vs Fast Casual 4–8 months" — independent of
   the preview state (F-04). RTL test asserts both. _(AC5 added 2026-12-16.)_

**Gated milestones:**

- **M1 — Router engine, commit path and wizard surface (implementable now on Epic 27's substrate):**
  30-1 decision matrix, shared constants and types + 36-row table test; 30-2 storage migration,
  shared type, OpenAPI; 30-3 goal-router API calling
  `LearnerTrackService.setTrack(..., "goal_router")`; 30-4 guest and session-boundary semantics;
  30-5 wizard surface (`/learn/goal-router`, four steps, preview provider seam with an honest
  `EmptyState`).
- **M2 — Blocked slice (real preview, post-gate wiring, verification) — scope transferred
  2026-12-15:** 30-6 preview-both-loops provider seam + real sample → **Epics 35/38**; 30-7
  post-gate flow wiring → **Epic 29**; 30-8 verification artifact completed here for the M1 scope.

Slice 0 (30-0) — BR pack, implementation spec, design spec and these premise corrections — is
completed 2026-12-15. Milestone slicing is owner-approved (Q8, 2026-12-15, option (a)): M1
(30-1…30-5) is **unblocked for M1 implementation** and completed 2026-12-15 (30-5 after the AC9
re-slice). **Scope transfer (recorded 2026-12-15):** the blocked M2 scope moved to its natural
owners — 30-6 → Epics 35/38, 30-7 → Epic 29 — and 30-8 completed for the M1 evidence, so Epic 30
closes on its M1 scope.

**Status (2026-12-15):** M1 complete — 30-0…30-5 `completed` (30-2 migration and 30-3/30-4 DB
integration tests verified against the Neon dev branch 2026-12-15; 30-5 `completed` 2026-12-15
after the AC9 re-slice — the M2 preview content and `/learn/tone-gate` link are owned by Stories
30.6 and 30.7). Epic AC1/AC2/AC4 verified 2026-12-15; Epic AC3 verified for its M1 read-only
preview scope, the real-sample scope transferred to Epics 35/38 (2026-12-15). 30-8 `completed`
2026-12-15 (M1 verification artifact); 30-6 and 30-7 `deferred` — moved to Epics 35/38 and Epic 29
(recorded 2026-12-15).

**Epic close (recorded 2026-12-15):** **CLOSED 2026-12-15** — all 4 ACs verified for the delivered
scope (AC1/AC2/AC4 2026-12-15, AC3 M1 read-only preview verified + real-sample scope transferred;
30-0…30-5, 30-8 completed; 30-6/30-7 deferred/moved); Tier 2 gates recorded; pre-existing reds
KF-006 (`design-audit` full baseline 271/394/665) and KF-009 (`check:load` Gate 17); the design-gate
post-implementation browser capture of `/learn/goal-router` was **not captured** (recorded as a
known limitation/close note — no capture claimed). The earlier Phase 5 "NOT CLOSED" record below is
preserved as history. Planning status stays `ratified`.

**Re-slice note (2026-12-15).** Story 30.5's AC9 originally bundled M2 work that cannot be completed
in that story (blocked on Epics 35/38 and Story 29-6) even though those additions were already
owned by successor stories. Per owner direction (2026-12-15) the M2 additions stay in the stories
that own them — 30.6 AC3 (real preview sample of both loops from the providers; null provider →
honest `EmptyState`) and 30.7 AC1/AC3 (router links to `/learn/tone-gate` when unpassed; no guard) —
and 30.5 AC9 was refined to its verified M1-scope guarantee (the router is not guarded and no
`/learn/tone-gate` link is rendered in M1) and ticked; 30-5 is `completed`. Planning lesson: a
story AC must not bundle blocked work already owned by successor stories — move it to the owner
story.

**Phase 5 close-readiness (2026-12-15, branch `epic-30-goal-based-router`, HEAD `5e98b7cd`):**
**NOT CLOSED.** Tier 2 gates green except two pre-existing reds — `check:load` (Gate 17: skill
`quality-gates-tier-2` 8,440 B over its 6,700 B budget, recorded at Epic 29) and `design-audit` full
(exit 1, 271 errors / 394 warnings / 665 findings, the pre-existing KF-006 baseline; zero goal-router
findings). The Phase 5 surface audit, Tier 2 results and the blocker chain (30-5 `completed` after
the 2026-12-15 re-slice; 30-6 blocked on Epics 35/38 preview providers; 30-7 blocked on Story 29-6
→ 34 → 31 → Q11; 30-8 planned, partially M1; Epic AC3 M2-gated) are recorded in the
[implementation README](../../issue-implementation/epic-30-goal-based-router/README.md#phase-5-close--blocked-2026-12-15).
Carry-forward is recorded in `## Incoming from Epic 30 (recorded 2026-12-15)` in `epic-35.md`,
`epic-38.md`, `epic-40.md`, `epic-41.md` and `epic-37.md` (plus `epic-29.md` after the 2026-12-15
scope transfer). Planning status stays `ratified`.

**UI scope:** `UI: wizard archetype (three questions + preview/confirm, "Step N of 4") — resolved by the design brief; no spine change, no new component.`
`wizard` archetype, `focus` mode, measure `wizard` (720px), route `/learn/goal-router` (owner-approved
Q7, 2026-12-15; a separate settings card is deferred), 18 registry components; step position =
`ProgressBar` +
step-position text (`PageHeader` eyebrow "Step N of 4" + live region); the questions use `RadioGroup`
inside `Box variant="dark"`; do not adopt or re-export spine `Stepper` (spine-react 0.10.0 ships
`Stepper` but `apps/frontend/src/shared/components/index.tsx` does not re-export it and it is not
in `.github/component-registry.json`; wizard archetype §13 composes `ProgressBar`); registry
components only, no local component registration; shared-component stories only (no page/feature
story; surface state matrix via RTL integration + a11y); `provenance: none`. The full composition is
in the [design spec](../../issue-implementation/epic-30-goal-based-router/design-spec.md).

**Dependencies:** needs 27 (`track`) — **landed**: `PhaseGate.track`, `LearnerTrackHistory`,
`LearnerTrackService.setTrack` exported from `ProgressionModule`. Epic 28 carries **no** preview
content (`UI: none`) — the "needs 28 (preview content)" premise is withdrawn. **29** is post-gate
sequencing, not authorization: the router is not guarded (BM-3's lock applies to track-specific
study queues only); the gate ↔ router navigation wiring (formerly Story 30.7, `deferred`) was
**moved to Epic 29** on 2026-12-15 and is recorded in `## Incoming from Epic 30 (recorded
2026-12-15)` there. **35/38** own the real preview content (AC3) — **moved to Epics 35/38** with
Story 30.6 on 2026-12-15 (recorded in their `## Incoming from Epic 30 (recorded 2026-12-15)`
sections). **37** consumes `weeklyStudyHours` (configurable, default 2 h —
`docs/planning/epics/epic-37.md:39,47`). **Blocks:** 31, 35, 37, 38, 40, 41 (their dependency lines list
30; 31 added 2026-12-16 — its moved 29-6 edits the router link) and 46 consumes the per-learner `syllabusPreference`; 35/38/40/41 read
`track`, and 40/41 branch on it. Cross-reference note (premise correction 11, resolved 2026-12-15;
dependency lines updated 2026-12-15): the dependency lines in `epic-35.md`, `epic-38.md`,
`epic-40.md` and `epic-41.md` did not list 30 (only `epic-37.md:47` does);
`## Incoming from Epic 30 (recorded 2026-12-15)` cross-reference sections were recorded in all four
receiving epics, the dependency lines now list 30 (recorded 2026-12-15), and the Epic 29 incoming
section was added 2026-12-15 with the moved 30.7 scope. _(Superseded 2026-12-16: Story 30.7's
router-side link edit is carried by **Epic 31** — Story 29-6 moved to Epic 31 in the 29 → 31 re-slice;
the old `29-6 → 34 → 31 → Q11` blocker chain is retired. The scope-transfer body below is kept as
history.)_

**Close criteria:** story docs + impls; goal-router wizard surface (shared-component stories only,
no page/feature story; surface state matrix via RTL integration + a11y; no spine `Stepper`);
Tier 1 + Tier 2; verification artifact with the full 36-row decision matrix (30 `standard_hsk`,
6 `fast_casual`) and the preview-does-not-commit test (M1 read-only preview evidence; the
real-provider preview scope moved to Epics 35/38, 2026-12-15). **Met 2026-12-15 for the delivered
scope** — epic closed.

## Scope transfer (recorded 2026-12-15)

Owner instruction (2026-12-15): "move the scope to a better home (other epic), so we can close epic
30". Epic 30 closes on its M1 scope (30-0…30-5, 30-8); the blocked M2 scope moved to its natural
owners:

- **Story 30.6 (preview-both-loops real sample + provider seam) → Epics 35 & 38** (`deferred` in
  the Epic 30 pack; ACs unticked with a pointer). **Epic 35** owns the `LoopPreview` provider
  contract, the read-only proposed `GET /v1/goal-router/preview` endpoint/wiring, the `standard_hsk`
  provider, and the goal-router preview step consuming real providers (replacing the M1
  `useLoopPreviews` null seam). **Epic 38** owns the `fast_casual` provider against the same
  contract. Moved scope + AC summary recorded in `## Incoming from Epic 30 (recorded 2026-12-15)`
  in `docs/planning/epics/epic-35.md` and `docs/planning/epics/epic-38.md`.
- **Story 30.7 (post-gate flow wiring) → Epic 29** (`deferred` in the Epic 30 pack; ACs unticked
  with a pointer). Owner-approved Q10 C1 (2026-12-15) — UX sequencing only, no router guard: the
  gate pass CTA links to `/learn/goal-router` when `track` is null; the router links to
  `/learn/tone-gate` when unpassed once Story 29-6 lands; `GET /v1/tone-gate/status`
  (`toneGateStatus: "/v1/tone-gate/status"`, `ROUTE_PATTERNS:37`) read; no new route; no redirect
  loops; blocked on 29-6 and 29-3/29-5 → 34 → 31 → Q11. Recorded in
  `## Incoming from Epic 30 (recorded 2026-12-15)` in `docs/planning/epics/epic-29.md` and
  cross-referenced in the Story 29.6 BR + implementation docs.
- **Story 30.8 (Epic 30 verification artifact) completed here** for the M1-delivered evidence
  (ACs re-scoped 2026-12-15; real-provider preview evidence carried to Epics 35/38). The record is
  [`story-30-8-epic-30-verification-artifact.md`](../../issue-implementation/epic-30-goal-based-router/story-30-8-epic-30-verification-artifact.md).
- **Epic AC3 amended 2026-12-15** to the M1 read-only preview scope (original text kept visible).
- **Carried to Epic 31 (recorded 2026-12-16).** The 29 → 31 re-slice moved Story 29-6 (with the moved
  Story 30.7 link clauses) to Epic 31, so the router-side link edit is owned by Epic 31. Epic 30 is
  shipped and stays unchanged: the edit is a **link-only edit** to the shipped router surface (the
  router links to `/learn/tone-gate` when the gate is unpassed; the gate pass CTA links to
  `/learn/goal-router` when `track` is null) — no guard, no new Story 30.x, no reopen.

**Owner-approved decisions (12, APPROVED 2026-12-15 — owner: "approve with the recommendation";
owner approved the architect's recommended default on every item):** (Q1) decision matrix as
proposed — certification → `standard_hsk`; not_sure → `standard_hsk` + `goalObjective = not_sure`;
everyday → `fast_casual` when handwriting = avoid, or handwriting = some with horizon ≤ 6 months,
else `standard_hsk`; (Q2) timeline → `weeklyStudyHours`: within_3m = 7, 3_to_6m = 5, 6_to_12m = 3,
open = 2; (Q3) syllabus option (a) — show/default `"2025"` (HSK 3.0) only, never present an
unmodelled "HSK 2.0" choice; (Q4) storage option A1 — extend `PhaseGate` with nullable columns
(`weeklyStudyHours`, `syllabusPreference`, `goalObjective`; raw answers optional), `track` written
only via `LearnerTrackService.setTrack(..., TRACK_SOURCES.GOAL_ROUTER)`; (Q5) guest option (a) —
session-local, sign-in handoff; (Q6) re-run option (a) — router re-run allowed either way at record
level, Fast Casual → Standard routes through Epic 41's bridge when available, reverse bridge post-v1
EXP-02; (Q7) route `/learn/goal-router`, defer the separate settings card; (Q8) milestone option (a)
— approve M1 now (30-1…30-5), M2 blocked (30-6…30-8); (Q9) preview option B1 — loop-owned preview
provider seam, real sample in M2, never a fabricated preview; (Q10) ordering option C1 — UX
sequencing only, no router guard; (Q11) field naming `goalObjective`; (Q12) studied-item residual —
no Epic 30 story blocked, carried as a one-line BR-time note. The full record is in the
[design spec](../../issue-implementation/epic-30-goal-based-router/design-spec.md) §11.

## Incoming from Epic 27 (recorded 2026-12-13)

- The learner record now carries `PhaseGate.track` (nullable) and an append-only `LearnerTrackHistory`.
  `LearnerTrackService.setTrack` is the only writer and is registered in `ProgressionModule`; this epic writes
  the first value through it. `null` means "not chosen" — never default it.
- If a settings surface for `HSK_SYLLABUS` is wanted, it belongs here; the flag currently resolves from the
  environment at backend module load.
- `setTrack(userId, track, source = TRACK_SOURCES.MANUAL)` defaults `source` to `"manual"`
  (`LearnerTrackService.ts:42-62`, default source `:45`) — Epic 30 must pass `TRACK_SOURCES.GOAL_ROUTER` (`"goal_router"`,
  `packages/shared-constants/src/learning-tracks.js:21-25`), or every router write is misattributed.
  A same-value set returns `{ changed: false }` and appends no history row.
- `LearnerTrackRepository.setTrack` performs one `prisma.$transaction` (upsert `PhaseGate` + insert
  `LearnerTrackHistory`, `LearnerTrackRepository.ts:65`, transaction `:71`); any goal-profile payload must join that
  transaction to stay atomic.
- `LearnerTrackService` was exported from `ProgressionModule`
  (`apps/backend/src/modules/progression/nest/progression.module.ts:59`), not from the `progression`
  module barrel (`apps/backend/src/modules/progression/index.ts:20-21` at recording). _(Pre-change
  history — Story 30-3 added the barrel export: `apps/backend/src/modules/progression/index.ts:24`,
  block `:22-25`.)_
- `GET /v1/progression/phase-gate` already returns the full `PhaseGate` row (including `track`) and
  at recording time (2026-12-13) was undocumented in OpenAPI — the 200 schema was a bare
  `type: object` at `apps/backend/src/shared/docs/openapi.yaml:637-638` (that range is now the
  `/v1/auth/logout` response schema). Story 30-2 documented it as the `PhaseGate` schema at `:141`,
  with GET/PUT refs at `:835`/`:868` (path `:820`); the shared `PhaseGate.track` recorded as an
  optional untyped `string?` (`packages/shared-types/src/index.ts:20`) is now
  `LearningTrack | null` (`:62`).

## Incoming from Epic 29 (recorded 2026-12-14)

- Epic 29 owns `RequireToneGateGuard`, the `TONE_GATE_REQUIRED` error contract and the tone-gate
  study-queue contract (Story 29.4). The gate substrate is landed (29-0/29-1/29-2/29-4):
  `PhaseGate.toneGatePassed` / `toneGatePassedAt`,
  `GATE_THRESHOLDS.TONE_GATE_MIN_CORRECT_PAIRS = 16`, `RequireToneGateGuard`, `TONE_GATE_REQUIRED`,
  the guest gate token, `GET /v1/tone-gate/drills` (`ROUTE_PATTERNS:36`) and
  `GET /v1/tone-gate/status` (`:37`).
- Ownership: Epic 29 owns the gate surface at `/learn/tone-gate` (owner-approved 2026-12-14); Epic 30
  owns the goal router and links to it. The gate route is Story 29-6 (`planned`, M2) and is not in
  `apps/frontend/src/shared/constants/paths.ts` yet.
- The guard applies to track-specific study queues only (BM-3's narrow lock; Epics 35/38 adopt it).
  Epic 30 must not guard the router: no `RequireToneGateGuard` on `/learn/goal-router`, no redirect
  on `toneGatePassed` (owner decision Q10 approved 2026-12-15 — option C1: UX sequencing only).
- Stories 29-3 (scoring orchestrator) and 29-5 (guest attempt budget) remain blocked on
  34 → 31 → Q11, so real gate pass state is not available yet; post-gate wiring is M2, Story 30-7.

**Residual note — studied-item definition (Q3/G3, recorded 2026-12-15):** `epics-25-49.md:308`
flagged the "studied-item" definition as a pre-epic-30 need. Feature-validation records G3 as needed
before Epic 42 (`docs/business/research/feature-validation-2026.md:89,156`). Recommended: not an
Epic 30 blocker; carried as a one-line BR-time item — owner decision Q12 approved 2026-12-15: no
Epic 30 story is blocked.

---

## Planning reconciliation (recorded 2026-12-15)

Owner-approved fix pass on the Epic 27–30 planning docs (2026-12-15). **Epic 30 remains closed on its
M1 scope; no reopen.**

- **30-2 AC4 re-sliced:** the delivered part (PhaseGate schema + the implemented
  `POST /v1/goal-router/decisions` documented in OpenAPI) stays in Story 30-2 (`completed`); the
  "proposed goal-router endpoints once implemented (30.6)" preview-openapi clause moved to
  **Epics 35/38** with the deferred Story 30.6. Recorded in the BR story 30-2 (2026-12-15).
- **30-5 AC9 wording corrected:** the parenthetical referring to Stories 30.6/30.7 as "both
  `planned`, M2" now reads `deferred` (moved 2026-12-15); the preserved original text keeps the
  earlier wording for history.
- **30.6 receiving obligations explicit:** `## Incoming from Epic 30 (recorded 2026-12-15)` in
  [epic-35.md](epic-35.md) and [epic-38.md](epic-38.md) now carries the explicit `LoopPreview`
  obligation + AC list; 30.7's moved clauses are Story 29-6 ACs in the Epic 29 BR pack.
- **Q7 deferred settings surface — explicit owner (recorded 2026-12-15):** **Epic 37** owns the
  deferred settings surface (settings-and-reports hybrid: configurable `weeklyStudyHours` target and
  the `syllabusPreference` settings entry); **Epic 46** consumes the per-learner `syllabusPreference`.
  Recorded in `epic-37.md` and `epic-46.md` `## Incoming from Epic 30 (recorded 2026-12-15)`.
- **Residual debt (recorded 2026-12-15, explicit unowned notes):** design-gate post-implementation
  browser capture of `/learn/goal-router` — not captured, unowned known limitation; missing
  `apps/frontend/src/features/goal-router/docs/design.md` — unowned docs debt (the design spec
  carries the design record); optional `GuestGoalChoice.syllabusPreference` narrowing to
  `GoalSyllabusPreference | null` — unowned optional typing fix (M1 re-review LOW). Recorded in the
  Epic 30 implementation README `## Epic close — 2026-12-15` (2026-12-15). **Owners assigned
  2026-12-16 (S-16):** the browser capture and the `design.md` doc debt → **Epic 48** (release
  readiness); the `GuestGoalChoice.syllabusPreference` typing fix → **Story 29-6** (now owned by
  **Epic 31**). No longer unowned.
- **Graph edges:** `epic-35.md`, `epic-38.md`, `epic-40.md`, `epic-41.md` dependency lines now list
  30; `epic-46.md` dependency line now needs 27, 28 and 30 and carries
  `## Incoming from Epic 30 (recorded 2026-12-15)`; Epic 34's "Unblocks" now lists 29.
- **Roadmap:** the Epic 30 row in [epics-25-49.md](../epics-25-49.md) now records the reduced M1
  closure + moved items (recorded 2026-12-15).

Back to the index: [Epic Plan 25-49](../epics-25-49.md)
