---
purpose: "Epic 30 implementation spec — the goal-based router: Closed 2026-12-15 on the M1 scope — 30-0…30-5 and 30-8 completed (30-2…30-4 DB-verified on the Neon dev branch 2026-12-15); 30-6 deferred → Epics 35/38, 30-7 deferred → Epic 29 (scope transfer recorded 2026-12-15); AC3 verified for its M1 read-only preview scope"
status: completed
last-verified: 2026-12-15
type: epic
---

# Epic 30: Goal-Based Router — Implementation

**BR Reference:** [`docs/business-requirements/epic-30-goal-based-router/README.md`](../../business-requirements/epic-30-goal-based-router/README.md)

**Status:** **Completed — 2026-12-15 (Epic 30 closed on the M1 scope after the owner-directed scope
transfer).** Slice 0 (Story 30.0 docs pack, design spec, premise corrections) completed 2026-12-15;
12 owner decisions approved 2026-12-15; Phase 2 design gate owner-approved 2026-12-15; M1
(30-0…30-5) implementation landed 2026-12-15 — 30-0…30-5 `completed` (30-2 migration apply/row
check and 30-3/30-4 DB integration tests verified against the Neon dev branch 2026-12-15; 30-5
`completed` 2026-12-15 after the AC9 re-slice). **Scope transfer (recorded 2026-12-15):** 30-6
(preview-both-loops real sample + provider seam) → **Epics 35/38**; 30-7 (post-gate flow wiring) →
**Epic 29**; both `deferred`, ACs unticked; 30-8 verification artifact `completed` for the M1
evidence. See `## Epic close — 2026-12-15`. **Preserved history:** "phase 5 close — NOT CLOSED
(2026-12-15, HEAD `5e98b7cd`): Epic AC3 M2-gated; 30-6…30-8 unbuilt" (recorded below).

**Last Updated:** December 15, 2026

---

## Epic Summary

**Goal:** ship the goal-based router — the three-question decision matrix, additive storage for
`weeklyStudyHours` / syllabus preference / "not sure" intent, a goal-router API that writes `track`
through `LearnerTrackService.setTrack` with `source = "goal_router"`, guest/session semantics, the
`wizard` surface at `/learn/goal-router`, the preview-both-loops seam, and the verification artifact.

**Key Points:**

- **Slice verdict: M1 landed 2026-12-15 on Epic 27's substrate; Epic 30 closed 2026-12-15 on the
  M1 scope after the owner-directed scope transfer.** Epic 27 landed
  `PhaseGate.track` (`schema.prisma:279`), append-only `LearnerTrackHistory` (`:312-321`),
  `LEARNING_TRACKS` / `TRACK_SOURCES` (`packages/shared-constants/src/learning-tracks.js:12-25`) and
  `LearnerTrackService.setTrack` as the only writer (`LearnerTrackService.ts:42`, exported from
  `ProgressionModule` at `nest/progression.module.ts:59` and from `progression/index.ts:24-25`).
  Epic 28 carries no preview content (`UI: none`), Epics 35/38 are unbuilt, and Story 29-6
  (`/learn/tone-gate`) is `planned`. M1 commits: `610cd825` (30-1), `7c769956` (30-2), `49989efd`
  (30-3), `e4a73209` (30-4), `1c384706` (30-5); M1 review fix commits: `ed7210bd` (30-3),
  `b00fa4d5` (30-4), `f5582d20` (30-5); docs fix `f48affb7`. M1 DB verification (2026-12-15):
  migration applied to the Neon dev branch; `goal-router.test.ts` 4/4, `learner-track.test.ts` 1/1
  and progression parity 41/41 passed — 30-0…30-5 `completed` (30-5 after the 2026-12-15 AC9
  re-slice). **Scope transfer (recorded 2026-12-15):** 30-6 → Epics 35/38; 30-7 → Epic 29; 30-8
  `completed` for the M1 evidence; both moved stories `deferred` with ACs unticked.
- **Measured tree (2026-12-15, after M1).** `apps/backend/src/modules/` has **17** modules including
  `goal-router`; `apps/frontend/src/features/` has **16** features including `goal-router`.
  `ROUTE_PATTERNS` has `goalRouterDecisions: "/v1/goal-router/decisions"` (`:38`, POST) — no preview
  route; `paths.ts` has `learn_goal_router` (`:32,56`) — no tone-gate or onboarding constant;
  `.github/page-inventory.json` has **21** entries (19 conforms, 2 existing diverges) with **2**
  wizard entries (`/learn/foundations`, `/learn/goal-router`); `.github/component-registry.json` has
  **46** components (39 shared; the 18 in the design-gate pool all exist).
- **The source-default trap is closed in code.** `LearnerTrackService.setTrack(userId, track, source =
TRACK_SOURCES.MANUAL, goalProfile?)` defaults `source` to `"manual"` (`:42`); `GoalRouterService`
  passes `TRACK_SOURCES.GOAL_ROUTER` explicitly and `setTrack` rejects a `goalProfile` with any other
  source (`:54-55`). The repository's `setTrack` is one `prisma.$transaction`
  (`LearnerTrackRepository.ts:65`); the goal payload joins that transaction. A same-value set returns
  `{ changed: false }` with no history row (goal fields still upsert).
- **Goal state storage and OpenAPI landed; migration applied to the Neon dev branch (2026-12-15).**
  Five nullable `PhaseGate` columns — `weeklyStudyHours`, `syllabusPreference`, `goalObjective`,
  `goalHorizon`, `handwritingTolerance` (`schema.prisma:282-286`) — via hand-written migration
  `20261215120000_add_goal_router_fields`; `GET /v1/progression/phase-gate` is documented via the
  `PhaseGate` OpenAPI schema (`openapi.yaml:820,835,868`). `npm run db:migrate:deploy
--workspace=@mandarin/backend` exited 0 on the Neon dev branch; `prisma migrate status` reports
  the schema up to date; `information_schema` confirms all five columns nullable and the 6 existing
  `PhaseGate` rows null on every new field.
- **Preview is honest or absent (AC3 M1 scope).** No preview content exists; the design is a
  loop-owned preview provider seam (Epics 35/38) with an honest `EmptyState` in M1 — never a
  fabricated sample; `useLoopPreviews` (M1) returns both previews as `null` with no network call;
  preview is read-only, only the confirm CTA writes. **Scope transfer (recorded 2026-12-15):** the
  real preview sample (Story 30.6) moved to Epics 35 (contract, proposed
  `GET /v1/goal-router/preview` endpoint/wiring, `standard_hsk` provider, preview step) and 38
  (`fast_casual` provider).
- **Design brief materialised; Phase 2 design gate owner-approved 2026-12-15.** `wizard`/`focus`,
  measure `wizard` 720px, `ProgressBar` + step-position text (no spine `Stepper`), 18 registry
  components in the approved pool (M1 renders 12; the step-4 summary and handoff cards use
  `Box variant="card"` because spine `Card` has no children slot), shared-component stories only,
  `provenance: none`, route `/learn/goal-router` (owner-approved Q7, separate settings card
  deferred). All 12 owner decisions are APPROVED 2026-12-15 (owner: "approve with the
  recommendation"; design spec §11); no open owner decision remains.
- **M1 verification summary (reported by engineers after the 2026-12-15 fix pass).** Shared
  constants 5 files / 42 tests passed; shared-types tsc passed; backend typecheck/lint passed;
  backend full unit 84 files / 861 tests passed; frontend targeted tests 8 files / 53 tests passed;
  frontend full suite 169 files / 1274 tests passed; frontend build passed; eslint on touched files
  reported 0; `format:check` passed; `design:lint` passed (0 findings); `design-audit:foundation`
  PASS; `design-audit` full run 271 errors / 394 warnings / 665 findings identical to the
  pre-existing baseline (no goal-router findings; pre-existing `GuestUpsell` heading warning at line
  45); `check:page-inventory` PASS (21 entries, 19 conforms, 2 existing diverges);
  `check:module-boundaries` PASS; `check:registry-stories` PASS (39 shared components).
  **DB verification completed 2026-12-15 on the Neon dev branch:** `prisma migrate deploy` exit 0
  (schema up to date); `tests/integration/goal-router.test.ts` 4/4, `learner-track.test.ts` 1/1,
  `quiz-progression-parity.test.ts -t "progression"` 41/41 (`RUN_DB_WRITE_TESTS=1`); app-level read
  returned the full goal-row fields; cleanup audit 0 synthetic rows. **Skipped honestly:**
  `test-storybook` not run at M1 (shared component `GuestUpsell` changed in `b00fa4d5` — optional
  `state` prop + registry description — while no shared story file changed); Tier 2 re-ran it
  2026-12-15: exit 0 — 40 files / 158 tests; design-gate post-implementation browser capture of
  `/learn/goal-router` remains pending for Story 30.8.
  `apps/frontend/src/features/goal-router/docs/design.md` does not exist.

## Technical Overview

The epic delivers four capabilities and one surface:

1. **Decision matrix + shared types (30.1, completed 2026-12-15)** — one pure shared module
   `packages/shared-constants/src/goal-router.js` + `index.d.ts` with option constants, the timeline
   → hours table, `decideGoal(answers)` and validation; exhaustive 36-row table test (30
   `standard_hsk`, 6 `fast_casual`); typed `LearningTrack` and optional `PhaseGate` fields.
2. **Storage + contract (30.2, completed — DB-verified 2026-12-15)** — an additive nullable migration
   on `PhaseGate` (owner decision Q4 approved 2026-12-15, option A1) for `weeklyStudyHours`,
   `syllabusPreference`, `goalObjective` and optional raw answers; shared type alignment; OpenAPI
   documents the `PhaseGate` payload and the implemented decision endpoint (preview endpoint M2).
   Migration applied to the Neon dev branch 2026-12-15 (columns nullable, 6/6 existing rows null).
3. **Goal-router API + semantics (30.3, 30.4, completed — DB-verified 2026-12-15)** — the
   implemented decision endpoint `POST /v1/goal-router/decisions` (`ROUTE_PATTERNS.goalRouterDecisions`)
   validates and recomputes the matrix, then writes through `LearnerTrackService.setTrack(userId,
track, TRACK_SOURCES.GOAL_ROUTER, goalProfile)` in the single transaction; guest session-local
   choice + sign-in handoff; registered read path via `GET /v1/progression/phase-gate` /
   `usePhaseGate`. Opt-in DB integration test passed 4/4 on the Neon dev branch 2026-12-15;
   `learner-track.test.ts` 1/1 and progression parity 41/41 passed.
4. **Surface + preview + gate link (30.5 `completed` 2026-12-15 after the AC9 re-slice; 30.6/30.7
   deferred/moved 2026-12-15; 30.8 completed 2026-12-15)** — the `wizard` surface at
   `/learn/goal-router` (four steps, `Step N of 4`), 12 of the 18 approved registry components
   rendered, preview step wired to `useLoopPreviews` (M1 null seam) with an honest `EmptyState`;
   the real preview sample (Epics 35/38) and the post-gate navigation wiring (Story 29-6) were moved
   with Stories 30.6 (→ Epics 35/38) and 30.7 (→ Epic 29) on 2026-12-15 (AC9 re-sliced 2026-12-15
   to the verified M1-scope guarantee: no router guard, no `/learn/tone-gate` link). The
   verification artifact (30.8) is
   [`story-30-8-epic-30-verification-artifact.md`](story-30-8-epic-30-verification-artifact.md).

## Architecture Decisions

1. **A1 — extend `PhaseGate` with nullable columns (APPROVED 2026-12-15, owner approved the
   recommended default — Q4).** Rationale: one additive migration on the existing learner record;
   `GET /v1/progression/phase-gate` and `usePhaseGate` already read the row. Alternatives: A2 new
   `LearnerGoal` (1:1) table + module; A3 hybrid — not chosen. `track` stays written only through
   `LearnerTrackService.setTrack(..., TRACK_SOURCES.GOAL_ROUTER)`; no `track` on `User`;
   `LearnerProfile` is not revived.
2. **One pure shared decision matrix; server recomputes (Q1/Q2/Q3 APPROVED 2026-12-15, owner
   approved the recommended default).** Rationale: AC1's determinism needs one table; the backend
   never trusts a client-provided track. The frontend imports the module for display/prefill only.
3. **B1 — loop-owned preview provider seam (APPROVED 2026-12-15, owner approved the recommended
   default — Q9).** Rationale: Epics 35/38 own composition truth; Epic 30 fetches and renders only.
   B2 (static preview in Epic 30) is rejected as a fabricated sample; B3 (summary-only) is not AC3.
4. **C1 — UX sequencing only, no guard on the router (APPROVED 2026-12-15, owner approved the
   recommended default — Q10).** Rationale: BM-3's lock applies to track-specific study queues only
   (`business-model.md:147`); guarding the router would widen the lock and couple Epic 30 to the
   blocked 34 → 31 → Q11 chain.
5. **Design brief — `wizard` archetype, `focus`, measure `wizard` 720px, route
   `/learn/goal-router` (APPROVED 2026-12-15 — Q7; separate settings card deferred), 18 registry
   components, `provenance: none`.** Rationale: wizard archetype §13 composes `ProgressBar` +
   step-position text, `Box variant="dark"`, `RadioGroup`; spine `Stepper` is not re-exported nor
   registered; Epic 29's design gate resolved `ProgressBar` over `Stepper` for the sibling wizard.
   Shared-component stories only; surface states via RTL integration + a11y. No new component, no
   spine change, no local component registration.
6. **Owner decisions approved — 12 items, APPROVED 2026-12-15 (owner: "approve with the
   recommendation"; owner approved the recommended default on every item).** Decision matrix as
   proposed (Q1); timeline → `weeklyStudyHours` 7/5/3/2 (Q2); syllabus option (a) — show/default
   `"2025"` (HSK 3.0) only, never an unmodelled "HSK 2.0" choice (Q3); storage option A1 — nullable
   `PhaseGate` columns (Q4); guest option (a) — session-local, sign-in handoff (Q5); re-run option
   (a) — router re-run allowed either way at record level, Fast Casual → Standard through Epic 41's
   bridge when available, reverse bridge post-v1 EXP-02 (Q6); route `/learn/goal-router`, settings
   card deferred (Q7); milestone option (a) — M1 (30-1…30-5) approved now, M2 (30-6…30-8) blocked
   (Q8); preview option B1 — loop-owned preview provider seam, real sample in M2, never a fabricated
   preview (Q9); ordering option C1 — UX sequencing only, no router guard (Q10); field naming
   `goalObjective` (Q11); studied-item residual — no Epic 30 story blocked, carried as a one-line
   BR-time note (Q12). See design spec §11 for the full record.

## Technical Challenges & Solutions

Challenges recorded at planning time (resolved in M1 unless noted) and during the M1 implementation:

- **Source attribution trap (closed in M1).** `LearnerTrackService.setTrack` defaults `source =
"manual"` (`LearnerTrackService.ts:42`). `GoalRouterService` passes
  `TRACK_SOURCES.GOAL_ROUTER` explicitly; `setTrack` rejects a `goalProfile` with any other source
  before any write (`:54-55`); unit/repository tests assert the source and history payload; the
  opt-in DB integration test (`tests/integration/goal-router.test.ts`) asserts `source =
"goal_router"`, `previousTrack = null` — passed 4/4 on the Neon dev branch 2026-12-15
  (`RUN_DB_WRITE_TESTS=1`). A same-value re-run returns `{ changed: false }`, appends no history row
  and still upserts the goal fields.
- **`setTrack` barrel export (closed in M1).** `LearnerTrackService` is exported from
  `ProgressionModule` (`nest/progression.module.ts:59`) and now also from the `progression` module
  barrel (`modules/progression/index.ts:24-25`); `GoalRouterModule` imports `ProgressionModule` and
  constructs `GoalRouterService` via `useFactory` + `@Inject(LearnerTrackService)`
  (tsx/esbuild emits no decorator metadata). `goal-router.module.test.ts` resolves the wiring.
- **No preview content source (moved to Epics 35/38, 2026-12-15).** Epic 28 is dataset-only
  (`UI: none`); Epics 35/38 are unbuilt; no preview/sample/loop endpoint exists. `useLoopPreviews`
  (M1) returns `{ isLoading: false, error: false, standardHsk: null, fastCasual: null, retry }`
  with no network call; the preview step renders an honest `EmptyState`. The real preview sample
  (Story 30.6) moved to Epics 35/38 (recorded 2026-12-15); Epic AC3 closed for its M1 read-only
  preview scope.
- **Storage gap and OpenAPI drift (closed in M1; applied and verified on the Neon dev branch
  2026-12-15).** Five nullable columns added on `PhaseGate` (`schema.prisma:282-286`) via
  hand-written migration `20261215120000_add_goal_router_fields` with a commented reversal; shared
  `PhaseGate` type aligned; OpenAPI `PhaseGate` schema + GET/PUT refs (`openapi.yaml:820,835,868`)
  and the decision endpoint (`:3148`) documented. The migration is applied on the Neon dev branch
  (`prisma migrate deploy` exit 0; status "Database schema is up to date!"; columns nullable, 6/6
  existing rows null on the new fields).
- **HSK naming mismatch.** The tree models `"2025"` and `"2021-draft"` (no HSK 2.0;
  `hsk-word-counts.js:19-24`), and the `HSK_SYLLABUS` flag resolves from the environment once at
  backend module load (`apps/backend/src/config/hsk.ts:12-20`). Q3 approved 2026-12-15 (option
  (a)): `GOAL_ROUTER_SYLLABUSES` exposes only `"2025"` (HSK 3.0); `"HSK 2.0"` is never offered.
- **Guest semantics.** Guests have no learner row, no `track` in `createGuestPhaseGate()` and no
  history. Q5 approved 2026-12-15 (option (a)): session-local guest commit
  (`pinyinpal.goalRouter.v1`) + sign-in handoff (`persistGuestGoalChoice` clears the key only after a
  successful POST); AC4's history evidence is asserted for registered learners; no guest row is
  invented.
- **Re-run direction vs Epic 41.** Q6 approved 2026-12-15 (option (a)): the router re-run is allowed
  either way at record level; Fast Casual → Standard routes through Epic 41's bridge when available;
  the reverse bridge stays post-v1 EXP-02.
- **Design-gate implementation change — spine `Card` has no children slot.** Spine `CardProps`
  exposes `title`/`subtitle`/`supportingText`/`icon`/`badge`/destination only, not `children`, so it
  cannot host the step-4 summary lines + track `Badge`. The summary and handoff cards use
  `Box variant="card"` (in the approved 18-component pool); no new component, no spine change, no
  local registration. M1 renders 12 of the 18 approved components.
- **Design premise conflicts** (`Stepper`, "Storybook-first", missing `Incoming from Epic 29`) —
  corrected in `epic-30.md` on 2026-12-15 and recorded in the design spec's premise table; the Phase 2
  design gate was owner-approved 2026-12-15 (component set, pinned copy, state matrix, a11y rules,
  per-step wireframes — design spec's design-gate section).
- **DB verification completed on the Neon dev branch (2026-12-15).** Target confirmed as the Neon
  dev branch (PostgreSQL `neondb`, dev per `docs/guides/operations/secret-inventory.md`; never
  production), not a dedicated test DB. `prisma migrate status` initially reported 1 pending
  migration (`20261215120000_add_goal_router_fields`);
  `npm run db:migrate:deploy --workspace=@mandarin/backend` exited 0; status re-run reported
  "Database schema is up to date!"; `_prisma_migrations` shows the migration `finished=true`,
  `rolled_back=false`. `information_schema` confirmed the five columns nullable (`weeklyStudyHours`
  integer; `syllabusPreference`, `goalObjective`, `goalHorizon`, `handwritingTolerance` text),
  `track` unchanged, the 6 existing rows null on the new fields, no `User.track` column and no
  `LearnerProfile` table. Integration tests (`RUN_DB_WRITE_TESTS=1`):
  `tests/integration/goal-router.test.ts` 1 file / 4 tests passed;
  `tests/integration/learner-track.test.ts` 1 file / 1 test passed;
  `tests/integration/nest/quiz-progression-parity.test.ts -t "progression"` 1 file / 41 tests passed
  (includes the authed `GET /v1/progression/phase-gate` full-row read). App-level read after a
  goal-router commit returned `track=standard_hsk`, `weeklyStudyHours=5`,
  `syllabusPreference="2025"`, `goalObjective="certification"`, `goalHorizon="3_to_6m"`,
  `handwritingTolerance="some"`, history rows 1. Cleanup: synthetic users removed by the tests/read
  check; final audit synthetic rows 0, total `PhaseGate` rows back to 6, non-null goal fields 0.
  DB-verified ACs: 30-2 AC1/AC2; 30-3 AC3; 30-4 AC4. Stories 30-2…30-4 are `completed`; 30-5 was
  `in-progress` at this record (M2 AC9 + browser capture) and was re-sliced and marked `completed`
  later on 2026-12-15 — AC9 refined to the verified M1-scope guarantee (no guard, no
  `/learn/tone-gate` link); M2 additions owned by 30.6/30.7; browser capture pending Story 30.8.

### Doc Truth-Check

Verified 2026-12-15 against the tree (after M1 landed):

- [x] Endpoints match `ROUTE_PATTERNS` in `packages/shared-constants/src/index.js` (path + verb copied
      verbatim) — `progressionPhaseGate: "/v1/progression/phase-gate"` (`:19`; GET
      `@Get("phase-gate")` `progression-nest.controller.ts:147`, PUT `@Put("phase-gate")` `:202`),
      `toneGateDrills: "/v1/tone-gate/drills"` (`:36`, GET),
      `toneGateStatus: "/v1/tone-gate/status"` (`:37`, GET),
      `goalRouterDecisions: "/v1/goal-router/decisions"` (`:38`, POST, `@Post("decisions")`
      `goal-router-nest.controller.ts:41`,
      `@UseGuards(RequireAuthGuard)`, OpenAPI `:3148`). `GET /v1/goal-router/preview` remains
      **proposed** (not in `ROUTE_PATTERNS`, not implemented; Story 30.6 moved to Epics 35/38,
      2026-12-15).
- [x] Feature/module/component names verified against `apps/backend/src/modules/` (**17** modules:
      audio, auth, characters, chengyu, foundations, goal-router, grammar, health, mnemonics,
      phonetic-clusters, progression, quiz, radicals, readers, review, tone-gate, words) and
      `apps/frontend/src/features/` (**16** features: auth, character-hub, chengyu, dashboard,
      foundations, goal-router, grammar, lexical-hub, library, phonetic-clusters, progress, quiz,
      radicals, readers, review, word-hub). The 18 components in the design-gate pool exist in
      `.github/component-registry.json` (46 components, 39 shared); `Stepper` is not in the registry
      and is not re-exported by `apps/frontend/src/shared/components/index.tsx`.
- [x] Data source (static JSON vs Postgres/API) matches the backing service/repository code — `track`,
      the five goal columns and history are Postgres via Prisma
      (`schema.prisma:279-286,312-321`), written only by `LearnerTrackRepository.setTrack` (one
      `prisma.$transaction`, `LearnerTrackRepository.ts:65`) and read via
      `GET /v1/progression/phase-gate` / `usePhaseGate`; guest choice is browser `localStorage`
      (`pinyinpal.goalRouter.v1`); no preview data source exists (no static sample claimed).
- [x] All relative markdown links resolve — verified by `npm run check:doc-links` (128 current ·
      128 baseline · 0 new · 0 stale; 729 files scanned, exit 0 — re-run after the Phase 5 doc pass
      2026-12-15).
- [x] Last Updated / Last Update date is current (same commit as the edit) — 2026-12-15

> **Note:** PR / Merge Date / Key Commit stay literal `TBD` until commit, filled same-commit; never
> merge with TBD.

## Technical Implementation

### Architecture

```
Epic 27 substrate (landed)                         Epic 30 (M1 landed 2026-12-15; M2 blocked)
──────────────────────────                         ──────────────────
PhaseGate.track String? (schema.prisma:279)  ◄── 30.1 shared matrix + decideGoal (goal-router.js, pure)
  + 5 goal columns (:282-286)                      30.2 additive storage + shared type + OpenAPI
LearnerTrackHistory (:312-321)                    30.3 goal-router API (POST /v1/goal-router/decisions)
LearnerTrackService.setTrack(userId, track,   ◄──    validates + recomputes → setTrack(..., "goal_router", goalProfile)
  source = "manual", goalProfile?) — ONLY writer     one prisma.$transaction → PhaseGate upsert + history row
  exported by ProgressionModule (:59) + barrel  30.4 registered read via usePhaseGate; guest session-local
  (progression/index.ts:24-25)                       choice + sign-in handoff (no guest row)
GET /v1/progression/phase-gate (PhaseGate)    ◄── 30.5 /learn/goal-router wizard (wizard/focus, Step N of 4,
                                                    12 of 18 approved components, ProgressBar + step text,
                                                    useLoopPreviews M1 null seam → honest EmptyState)
Epics 35/38 preview providers (unbuilt)       ──► 30.6 deferred → Epics 35/38 (proposed preview endpoint, providers, preview step)
Story 29-6 /learn/tone-gate (planned)          ──► 30.7 deferred → Epic 29 (post-gate link wiring, no guard on the router)
                                                 30.8 verification artifact completed 2026-12-15 for the M1 evidence
                                                   (36-row matrix, M1 no-commit, history, intent, guest, a11y)
```

### API Endpoints (if applicable)

**Implemented (verbatim from `ROUTE_PATTERNS`):**

- `POST /v1/goal-router/decisions` — `goalRouterDecisions`
  (`packages/shared-constants/src/index.js:38`); `@Controller("v1/goal-router")` +
  `@Post("decisions")` (`goal-router-nest.controller.ts:41`), `@HttpCode(200)`,
  `@UseGuards(RequireAuthGuard)`. Body `{ objective, horizon, handwriting, syllabusPreference? }`;
  200 response `{ track, previousTrack, changed, weeklyStudyHours, syllabusPreference, goalObjective,
historyEntryCreated }`; 400 `VALIDATION_ERROR`; 401 `AUTH_REQUIRED` / 403 `INVALID_TOKEN`
  (guard); 500 `UPDATE_FAILED`. Validates + recomputes `decideGoal`; writes through
  `LearnerTrackService.setTrack(userId, track, TRACK_SOURCES.GOAL_ROUTER, goalProfile)` in one
  transaction; same track → `changed: false`, no history row, goal fields upserted. OpenAPI
  (`openapi.yaml:3148`).
- `GET /v1/progression/phase-gate` — `progressionPhaseGate`
  (`packages/shared-constants/src/index.js:19`); `@Get("phase-gate")`
  (`progression-nest.controller.ts:147`). Returns the full `PhaseGate` row (including `track`, the
  five goal fields, `toneGatePassed`, `toneGatePassedAt`); OpenAPI 200 schema references
  `#/components/schemas/PhaseGate` (`openapi.yaml:835`).
- `PUT /v1/progression/phase-gate` — `@Put("phase-gate")` (`progression-nest.controller.ts:202`);
  accepts only `{phase?, passed?, gateCriteria?}` and **cannot** set `track`; OpenAPI 200 references
  the `PhaseGate` schema (`:868`).
- `GET /v1/tone-gate/status` — `toneGateStatus` (`ROUTE_PATTERNS:37`), reserved for 30.7 when the
  gate link lands.

**Proposed (NOT in `ROUTE_PATTERNS`, NOT implemented — M2):**

| Proposed                                                                         | Auth                                      | Request / response                                                      | Behaviour                                                                                                        |
| -------------------------------------------------------------------------------- | ----------------------------------------- | ----------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `GET /v1/goal-router/preview` (moved to Epics 35/38 with Story 30.6, 2026-12-15) | `OptionalAuthGuard` or public (read-only) | `{ standardHsk: LoopPreview \| null, fastCasual: LoopPreview \| null }` | Read-only; no writes, no `setTrack`; delegates to Epics 35/38 preview providers; null when a provider is absent. |

Guests: no server write endpoint; guest commit is frontend local storage only
(`pinyinpal.goalRouter.v1`, Q5 approved 2026-12-15 — option (a): session-local + sign-in handoff).
Validation errors: structured rejection for unknown option values, syllabus on non-certification,
invalid hours (400 `VALIDATION_ERROR`).

### Component Relationships

```
GoalRouterPage (/learn/goal-router, 30.5) → GoalRouterWizard — wizard / focus / measure wizard (720px)
  PageShell(archetype="wizard") → PageStack → live region (role="status")
  → ProgressBar (4 steps) → PageHeader (eyebrow "Step N of 4") → focus anchor (sr-only)
  → Box variant="dark" (steps 1–3) → RadioGroup (choices) + conditional syllabus line + hours helper
  → Box variant="card" (step-4 summary + handoff; spine Card has no children slot)
  → Badge / Icon (labels, never colour alone) → Button (primary / ghost) / TextLink
  → EmptyState (no preview provider — honest, never fake) → GuestUpsell (guest sign-in handoff)
  → Box variant="error" (inline commit/preview error + retry, role="alert")
  → Box variant="pass" (registered confirmation, focus target)
  Consumes: shared goal-router constants (30.1, display/prefill only);
            POST /v1/goal-router/decisions (30.3, confirm CTA only);
            useLoopPreviews (M1 null seam; preview endpoint 30.6 — M2);
            GET /v1/progression/phase-gate / usePhaseGate (30.4, registered read);
            localStorage `pinyinpal.goalRouter.v1` (30.4, guest only)
```

No component is invented; no spine `Stepper`; no local component registration; shared-component
stories only (no page/feature story).

## Code Review Outcome

**Verdict: REJECTED** (0 high, 3 medium, 4 low) — Epic 30 documentation-pack review, 2026-12-15. All 7
findings were resolved in the 2026-12-15 docs fix pass.

| #   | Severity | Finding                                                                                                                                                                          | Resolution                                                                                                                                                                                                                 |
| --- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | MEDIUM   | `docs/business-requirements/epic-30-goal-based-router/README.md:82-84` cited a stale epic line for `UI-FIX-01`                                                                   | Citation corrected to `docs/planning/epics/epic-30.md:34-36` (verified against the current epic text)                                                                                                                      |
| 2   | MEDIUM   | `docs/business-requirements/README.md:41` and `docs/issue-implementation/README.md:41` listed Epic 30 as `Planned`, contradicting the epic's `in-progress` status and vocabulary | Both index rows changed to `In Progress (30-0 docs complete 2026-12-15; M1 planned; M2 blocked on Epics 35/38 and Story 29-6)`                                                                                             |
| 3   | MEDIUM   | `docs/business-requirements/epic-29-shared-pinyin-tone-gate/README.md:154-155` cited a stale epic line and quoted wording that no longer matches the rewritten epic              | Citation and quote updated to the corrected post-gate sequencing wording at `epic-30.md:116-117` ("post-gate sequencing, not authorization", verified against the current epic text); the Epic 29 statement is kept intact |
| 4   | LOW      | Return-key naming drift in `decideGoal` output versus the proposed column name (`goalObjective`)                                                                                 | Renamed to `goalObjective` in the design spec, BR story 30-1 and impl story 30-1; the Q11 alternative reworded to remove the stale name                                                                                    |
| 5   | LOW      | Imprecise OpenAPI 200 schema citation (line range included the closing response block; 11 occurrences across 6 files in the Epic 30 pack)                                        | Corrected to `openapi.yaml:637-638` (schema + bare `type: object`) in every occurrence (verified against `apps/backend/src/shared/docs/openapi.yaml:637-638`)                                                              |
| 6   | LOW      | `docs/issue-implementation/epic-30-goal-based-router/README.md:242-251` said no reviewer pass had run                                                                            | Replaced with the `REJECTED` verdict (0 high, 3 medium, 4 low) and this findings/resolution table                                                                                                                          |
| 7   | LOW      | `docs/issue-implementation/epic-30-goal-based-router/story-30-1-decision-matrix-shared-constants-and-types.md:61` heading used the wrong spec name ("decision spec") for §2      | Heading corrected to "design spec §2"                                                                                                                                                                                      |

**Owner approval record (2026-12-15):** the owner approved all 12 open Epic 30 decisions with the
architect's recommended defaults — owner verbatim: "approve with the recommendation". This line is
appended to the preserved REJECTED verdict and findings/resolution history above (REJECTED →
resolved → owner-approved); the history is not erased. M1 (30-1…30-5) is unblocked for
implementation; M2 (30-6…30-8) remained blocked on Epics 35/38 and Story 29-6 (and 29-3/29-5 → 34 →
31 → Q11) — **scope transfer (recorded 2026-12-15):** 30-6 → Epics 35/38, 30-7 → Epic 29, 30-8
completed for the M1 evidence; see `## Epic close — 2026-12-15`. See design spec §11 for the
decision record.

**Design gate owner approval (2026-12-15):** the owner approved the Story 30-5 design-gate
deliverable (component set, pinned copy, state matrix, a11y rules, per-step wireframes; delivered
inline, Epic 29 precedent) on 2026-12-15; the record is in the design spec's "Phase 2 design gate —
component set and states" section.

**M1 implementation record (2026-12-15, branch `epic-30-goal-based-router`):**

| Story | Commit     | Outcome                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ----- | ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 30.1  | `610cd825` | `completed` — shared decision matrix (`goal-router.js`, exports + `index.d.ts`), typed shared fields; 36-row table test (30 `standard_hsk`, 6 `fast_casual`); shared constants 5 files / 42 tests passed; shared types narrowed to closed unions in fix `ed7210bd`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| 30.2  | `7c769956` | `completed` — `PhaseGate` five nullable columns + hand-written migration `20261215120000_add_goal_router_fields`, OpenAPI `PhaseGate` schema/get/put refs + contract tests; shared-type `syllabusPreference` narrowed in fix `ed7210bd`; DB-verified on the Neon dev branch 2026-12-15 (`prisma migrate deploy` exit 0, status up to date, columns nullable, 6/6 existing rows null)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| 30.3  | `49989efd` | `completed` — `goal-router` module, `POST /v1/goal-router/decisions` (`RequireAuthGuard`, 200, 400 `VALIDATION_ERROR`, 500 `UPDATE_FAILED`), `setTrack(..., GOAL_ROUTER, goalProfile)` atomic write; fix `ed7210bd` removed dead `GoalAnswerDto`, narrowed `GoalProfile` / shared unions, fixed `it.each` title, `GoalRouterService.test.ts` 9 `it` blocks / 14 test cases; DB integration test passed 4/4 on the Neon dev branch 2026-12-15 (`RUN_DB_WRITE_TESTS=1`), `learner-track.test.ts` 1/1, progression parity 41/41, app-level read returned track + goal fields, cleanup audit 0 synthetic rows                                                                                                                                                                                                                                                                   |
| 30.4  | `e4a73209` | `completed` — guest storage `pinyinpal.goalRouter.v1` (`read/save/clearGuestGoalChoice`), handoff `persistGuestGoalChoice`; fix `b00fa4d5` gated handoff on draft match, clears key after any successful server write, keeps auth return path (`GuestUpsell` `state`; `{ from: "/learn/goal-router" }`), immediate step-4 return, `normalizeSyllabusPreference`; AC4 DB evidence verified on the Neon dev branch 2026-12-15 (`LearnerTrackHistory` `source = "goal_router"`, `previousTrack = null`; app-level read; cleanup audit 0 synthetic rows, 6 total `PhaseGate` rows, 0 non-null goal fields)                                                                                                                                                                                                                                                                      |
| 30.5  | `1c384706` | `completed` — `/learn/goal-router` (`learn_goal_router`, `LearnRoutes` → `GoalRouterPage`), page-inventory entry (`conforms`), `pageChrome` wizard entry, wizard components/hooks, 4 steps, honest preview `EmptyState`, commit/retry/guest/handoff/success, no guard, no `/learn/tone-gate` link; fixes `b00fa4d5`/`f5582d20` trimmed the barrel (new hook tests `useGoalRouter.test.tsx`, `useLoopPreviews.test.ts`; GuestUpsell/RegisterPage tests; integration coverage for register return path, immediate handoff, edited-draft commit); design gate owner-approved 2026-12-15; AC1–AC8 verified; **AC9 re-sliced 2026-12-15** to the verified M1-scope guarantee (no guard, no `/learn/tone-gate` link) and ticked — the M2 additions (real preview content, `/learn/tone-gate` link) are owned by 30.6 (AC3) and 30.7 (AC1/AC3); browser capture pending Story 30.8 |

Engineer-reported gate results after the fix pass (2026-12-15): shared constants 5 files / 42 tests
passed; shared-types tsc passed; backend typecheck/lint passed; backend full unit 84 files / 861
tests passed; frontend targeted tests 8 files / 53 tests passed; frontend full suite 169 files /
1274 tests passed; frontend build passed; eslint on touched files reported 0; `format:check` passed;
`design:lint` passed (0 findings); `design-audit:foundation` PASS; `design-audit` full run 271
errors / 394 warnings / 665 findings identical to the pre-existing baseline (no goal-router
findings; pre-existing `GuestUpsell` heading warning at line 45); `check:page-inventory` PASS (21
entries, 19 conforms, 2 existing diverges); `check:module-boundaries` PASS; `check:registry-stories`
PASS (39 shared components). **DB verification completed 2026-12-15 on the Neon dev branch:**
migration `20261215120000_add_goal_router_fields` applied (`prisma migrate deploy` exit 0, status
"Database schema is up to date!"); `tests/integration/goal-router.test.ts` 4/4,
`learner-track.test.ts` 1/1, `quiz-progression-parity.test.ts -t "progression"` 41/41
(`RUN_DB_WRITE_TESTS=1`); app-level read returned `track=standard_hsk`, `weeklyStudyHours=5`,
`syllabusPreference="2025"`, `goalObjective="certification"`, `goalHorizon="3_to_6m"`,
`handwritingTolerance="some"`, history rows 1; cleanup audit 0 synthetic rows, 6 total `PhaseGate`
rows, 0 non-null goal fields. **Skipped honestly:** `test-storybook` not run at M1 (shared component
`GuestUpsell` changed in `b00fa4d5` — optional `state` prop + registry description — while no
shared story file changed); design-gate post-implementation browser capture of `/learn/goal-router`
remains pending for Story 30.8.
`apps/frontend/src/features/goal-router/docs/design.md` does not exist. (Tier 2 on 2026-12-15
re-ran `test-storybook`: exit 0 — 40 files / 158 tests; see `## Phase 5 close — blocked (2026-12-15)`.)

**M1 implementation review (2026-12-15, branch `epic-30-goal-based-router`):**

**Verdict: REJECTED** (1 HIGH, 2 MEDIUM, 6 LOW = 9 findings). All 9 findings were resolved in the
2026-12-15 fix commits `ed7210bd`, `b00fa4d5`, `f5582d20`.

| #   | Severity | Finding                                                                                                                                                                                            | Resolution                                                                                                                                                                                                                                                              |
| --- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | HIGH     | The authenticated handoff was offered (and submitted the device-local guest choice) even after the learner edited answers; a normal registered commit also did not clear `pinyinpal.goalRouter.v1` | Resolved (`b00fa4d5`) — handoff only while the draft matches the device-local choice; edited answers commit as a normal registered write; `clearGuestGoalChoice()` runs after **any** successful server write; covered by `useGoalRouter.test.tsx` + wizard integration |
| 2   | MEDIUM   | Auth return path was lost: `GuestUpsell` could not forward router `state`, so register/login did not return to `/learn/goal-router`                                                                | Resolved (`b00fa4d5`) — `GuestUpsell` forwards optional router `state` (registry description updated); goal-router register CTA passes `{ from: "/learn/goal-router" }`; `GuestUpsell.test.tsx` + `RegisterPage.test.tsx` added                                         |
| 3   | MEDIUM   | An authenticated visitor returning with a matching device-local choice had to re-answer steps 1–3 instead of seeing the handoff immediately                                                        | Resolved (`b00fa4d5`) — `useGoalRouter` initialises on step 4 (or moves there once auth resolves) when authenticated and `draftMatchesChoice(draft, localChoice)`; covered by wizard RTL + `useGoalRouter.test.tsx`                                                     |
| 4   | LOW      | `GoalProfile` and shared types used loose `string` for goal fields; the shared-constants matrix returns a loose syllabus string                                                                    | Resolved (`ed7210bd`, `b00fa4d5`) — `GoalSyllabusPreference = "2025"` and closed union types in `GoalAnswers` / `GoalDecision` / `PhaseGate` / `GoalProfile`; `GoalRouterService.toSyllabusPreferenceOrNull`; frontend `normalizeSyllabusPreference`                    |
| 5   | LOW      | Dead `GoalAnswerDto` export in `apps/backend/src/modules/goal-router/types/index.ts` and the module barrel                                                                                         | Resolved (`ed7210bd`) — removed from types and barrel; barrel exports `GoalRouterService`, `GoalAnswersValidationError`, `GoalDecisionResponseDto`                                                                                                                      |
| 6   | LOW      | `GoalRouterService.test.ts` `it.each` title hard-coded "everyday" while interpolating the objective argument                                                                                       | Resolved (`ed7210bd`) — title is `"recomputes %s/%s/%s → %s with %i hours"`; file has 9 `it` blocks expanding to 14 test cases                                                                                                                                          |
| 7   | LOW      | `apps/frontend/src/features/goal-router/index.ts` over-exported internal step copy, prop/result types and hooks                                                                                    | Resolved (`f5582d20`) — barrel trimmed to the consumer-facing surface (`GoalRouterWizard`, storage helpers, guest/handoff copy constants, `studyHoursHelperText`)                                                                                                       |
| 8   | LOW      | Missing focused tests for `useGoalRouter` and the `useLoopPreviews` null seam                                                                                                                      | Resolved (`f5582d20`) — added `useGoalRouter.test.tsx` (2 tests) and `useLoopPreviews.test.ts` (1 test: both previews `null`, no network call)                                                                                                                          |
| 9   | LOW      | Missing regression tests for the register return path, immediate handoff offer and edited-draft commit                                                                                             | Resolved (`b00fa4d5`, `f5582d20`) — `GuestUpsell.test.tsx` state-forwarding case, `RegisterPage.test.tsx` goal-router return case, and wizard integration tests for the return path, immediate handoff and edited-draft commit                                          |

**Fix commits (2026-12-15):**

- `ed7210bd` — `fix(story-30-3): tighten goal-router types and remove dead export`: dead
  `GoalAnswerDto` removed; `GoalSyllabusPreference = "2025"` + union types in `GoalProfile` (and
  shared types); `GoalRouterService.toSyllabusPreferenceOrNull` added; `it.each` title fixed;
  shared-constants suite unchanged (5 files / 42 tests passed); shared-types tsc, backend
  typecheck/lint and backend unit 84 files / 861 tests passed.
- `b00fa4d5` — `fix(story-30-4): gate handoff on draft and keep auth return path`: handoff offered
  only while the draft matches the device-local choice; edited answers commit as a normal
  registered write; `pinyinpal.goalRouter.v1` cleared after **any** successful server write;
  authenticated return with a matching local choice lands directly on step 4; `GuestUpsell`
  forwards optional router `state` (registry description updated) and the goal-router register CTA
  passes `{ from: "/learn/goal-router" }`; `normalizeSyllabusPreference` added to narrow the
  shared-constants string to the closed union.
- `f5582d20` — `fix(story-30-5): trim goal-router barrel and cover fixes with tests`: feature barrel
  trimmed; new hook tests `useGoalRouter.test.tsx`, `useLoopPreviews.test.ts`; added
  GuestUpsell/RegisterPage tests and wizard integration coverage for the register return path,
  immediate handoff offer and edited-draft commit.
- `f48affb7` — `docs(epic-30): fix M1 review doc findings and record fix pass`: docs-only pass
  recording the fix pass and its gate results across the Epic 30 BR and implementation packs (no
  production code).

Post-fix gate results (engineer-reported, 2026-12-15): shared constants 5 files / 42 tests passed;
shared-types tsc passed; backend typecheck/lint passed; backend unit 84 files / 861 tests passed;
frontend targeted 8 files / 53 tests passed; frontend full suite 169 files / 1274 tests passed;
frontend build passed; eslint on touched files reported 0; `format:check` passed; `design:lint` 0;
`design-audit:foundation` PASS; `design-audit` full run 271 errors / 394 warnings / 665 findings
pre-existing baseline (no goal-router findings; pre-existing `GuestUpsell` heading warning line 45);
`check:page-inventory` PASS (21 entries, 19 conforms, 2 existing diverges);
`check:module-boundaries` PASS; `check:registry-stories` PASS. **DB verification completed
2026-12-15 on the Neon dev branch** (migration applied; `goal-router.test.ts` 4/4,
`learner-track.test.ts` 1/1, progression parity 41/41; app-level read; cleanup audit 0 synthetic
rows); DB-dependent ACs verified: 30-2 AC1/AC2, 30-3 AC3, 30-4 AC4; statuses are honest (30-0…30-5
`completed` — 30-5 after the 2026-12-15 AC9 re-slice; its former M2 additions are owned by
30.6/30.7; browser capture pending Story 30.8). `apps/frontend/src/features/goal-router/docs/design.md`
does not exist. Design-gate post-implementation browser capture of `/learn/goal-router` remains
pending for Story 30.8.

**M1 fix re-review (2026-12-15, branch `epic-30-goal-based-router`):**

**Verdict: APPROVED** — 9/9 prior findings PASS, 0 HIGH, 0 MEDIUM, 2 new LOW findings. Each of the
nine findings above was re-checked against the fix commits `ed7210bd`, `b00fa4d5` and `f5582d20`;
all nine pass. The re-review raised two new LOW findings:

| #   | Severity | Finding                                                                                                                                                                                                                                                                                  | Disposition                                                                                                                                         |
| --- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | LOW      | Inaccurate "no shared component/story changes" wording: shared component `GuestUpsell` changed in `b00fa4d5` (optional `state` prop + registry description), while no shared story file changed, and `test-storybook` was not run                                                        | Fixed in the 2026-12-15 docs follow-up commit on this branch — implementation README, BR README verification record, design spec and Story 30-5 doc |
| 2   | LOW      | Optional typing consistency: `GuestGoalChoice.syllabusPreference` is still `string \| null` (`apps/frontend/src/features/goal-router/types/index.ts:35`) and is assigned the shared matrix's loose `string` at `apps/frontend/src/features/goal-router/services/goalRouterStorage.ts:60` | Non-blocking; recorded as carry-forward/optional (could narrow to `GoalSyllabusPreference \| null`); deliberately not changed in M1                 |

### Carry-forward (recorded, deliberately not fixed here)

- **Epics 35/38 preview providers** — AC3's real preview sample (Story 30.6) waits for Epics 35/38 to
  expose read-only `LoopPreview` providers; M1 `useLoopPreviews` returns both `null` and renders an
  honest `EmptyState`; recorded here and in the design spec. **Moved 2026-12-15:** Story 30.6
  `deferred`; scope recorded in `## Incoming from Epic 30 (recorded 2026-12-15)` in `epic-35.md`
  (contract, endpoint/wiring, `standard_hsk` provider, preview step) and `epic-38.md` (`fast_casual`
  provider).
- **Story 29-6 `/learn/tone-gate` route** — post-gate wiring (Story 30.7) waits for Story 29-6 and
  real pass state from 29-3/29-5 (blocked on 34 → 31 → Q11); M1 renders no gate link and no guard.
  **Moved 2026-12-15:** Story 30.7 `deferred` → Epic 29; scope recorded in `epic-29.md`
  `## Incoming from Epic 30 (recorded 2026-12-15)` and cross-referenced in the Story 29.6 docs.
- **Story 30.8 verification artifact** — **completed 2026-12-15** for the M1-delivered evidence;
  the record is
  [`story-30-8-epic-30-verification-artifact.md`](story-30-8-epic-30-verification-artifact.md)
  (surviving record; `verification-artifacts/` is gitignored, local copy
  `verification-artifacts/epic-30-goal-based-router.md`). The real-provider preview evidence was
  moved to Epics 35/38; the design-gate browser capture of `/learn/goal-router` was **not captured**
  (recorded honestly — known limitation). **Preserved Phase 5 history (2026-12-15):** "unchanged —
  30-8 is `planned` and no artifact was written in the close pass."
- **Cross-reference gap** — `epic-35.md`, `epic-38.md`, `epic-40.md` and `epic-41.md` consume `track`
  / `weeklyStudyHours` but their dependency lines do not list Epic 30 (only `epic-37.md` does);
  **recorded 2026-12-15** as `## Incoming from Epic 30 (recorded 2026-12-15)` in `epic-35.md`,
  `epic-38.md`, `epic-40.md`, `epic-41.md` and `epic-37.md` (the dependency lines themselves are left
  unchanged); `epic-29.md` gained the same section for the moved 30.7 scope. **Updated 2026-12-15:**
  the dependency lines in `epic-35.md`, `epic-38.md`, `epic-40.md` and `epic-41.md` now list 30;
  `epic-46.md` now needs 27, 28 and 30 and carries `## Incoming from Epic 30 (recorded 2026-12-15)`;
  Epic 29's `Blocks:` line corrected (29 is not an authorization dependency for 30).
- **Settings surface for `HSK_SYLLABUS` / `weeklyStudyHours`** — assigned to Epic 30 by Epic 27's
  receiver table (`docs/business-requirements/epic-27-lexical-mastery-spine/README.md:433`);
  owner-approved deferral (Q7, 2026-12-15: re-run the router for now; no separate settings card).
  **Ownership recorded 2026-12-15:** the deferred settings surface is owned by **Epic 37** (the
  configurable `weeklyStudyHours` target + `syllabusPreference` settings entry); **Epic 46** is the
  consumer of the per-learner `syllabusPreference` (recorded in `epic-37.md` and `epic-46.md` incoming).
- **Studied-item definition (Q3/G3)** — `epics-25-49.md:306` residual; owner-approved Q12
  (2026-12-15): no Epic 30 story blocked (a 42-facing definition — `feature-validation-2026.md:89,156`);
  carried as a one-line BR-time note.
- **Feature design doc for `features/goal-router`** — verified 2026-12-15:
  `apps/frontend/src/features/goal-router/docs/design.md` **does not exist** (the feature has no
  `docs/` folder; coverage A1 lists goal-router as undocumented); the Epic 30 design spec carries
  the design record; a feature doc remains a docs debt.
- **Design-gate post-implementation browser capture** — the Story 30-5 design gate required a
  browser capture of the running app at `/learn/goal-router` (steps/states); it remains pending and
  is to be recorded in the Story 30.8 verification artifact (not claimed in the M1 record).
- **Optional typing consistency (M1 re-review LOW, non-blocking)** —
  `GuestGoalChoice.syllabusPreference` is `string | null`
  (`apps/frontend/src/features/goal-router/types/index.ts:35`) and is assigned the shared matrix's
  loose `string` at `apps/frontend/src/features/goal-router/services/goalRouterStorage.ts:60`;
  narrowing it to `GoalSyllabusPreference | null` is optional and deferred.

## Epic Close — Documentation Duty

| Surface                                | Outcome                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `docs/architecture.md`                 | verified current 2026-12-15 — backend module list **17** includes `goal-router`; the backend modules section carries the goal-router module; the frontend features list includes **Goal Router** (`features/goal-router`) and `GoalRouterPage` at `/learn/goal-router`; the documented route `POST /v1/goal-router/decisions` matches `ROUTE_PATTERNS.goalRouterDecisions` (`:38`, POST); `last-verified: 2026-12-15`; no Epic 30 drift found in the Phase 5 pass (no edit needed)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `README.md`, `apps/*/README.md`        | audited 2026-12-15 — root `README.md`: added a Goal Router bullet to Key Features and corrected two stale `Express API` claims to `NestJS 11 API` (Project Structure tree + Workspaces table); commands checked against root `package.json` scripts (all present). `apps/backend/README.md` verified current (API table carries `POST /v1/goal-router/decisions`); `apps/frontend/README.md` verified current (Goal Router section describes `/learn/goal-router`, `POST /v1/goal-router/decisions`, `pinyinpal.goalRouter.v1`, honest `EmptyState`, no route guard)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `docs/knowledge-base/`, `docs/guides/` | extracted `docs/knowledge-base/practices/single-source-decision-matrix.md` (indexed in `docs/knowledge-base/README.md`, cross-linked from Stories 30-1 and 30-3) — the one pure shared matrix (client display/prefill, server validate + recompute; 36-row table test). Guides audit fixed Epic 30 drift: `getting-started/project-overview.md` feature/module lists now include `goal-router`; `setup/backend-development.md` modules (16)→(17); `conventions/frontend.md` feature list re-derived (16 features); `design/page-archetypes.md` maps the `wizard` archetype to `/learn/goal-router` (`epics: [30]`, first wizard consumer); `testing/known-failures.md` re-verified against Tier 2 (KF-001 and KF-002 moved to Resolved — `test:full` exit 0 with 0 failures, `lint` exit 0 with 0 errors; KF-004 moved to Resolved — `format:check` exit 0; KF-005 pinned-baseline wording (128/128); KF-006 re-measured 271/394/665; KF-009 added for pre-existing `check:load`); `apps/backend/docs/design.md` module counts 16→17. `operations/secret-inventory.md` reviewed for Epic 30 scope only (no env var or secret added; content unchanged, so its `last-verified: 2026-09-04` date was not bumped; still marked `review` in `docs/README.md`). Dates bumped 2026-12-15 on the files edited in this pass only |
| `docs/coverage.md`, `docs/README.md`   | `npm run generate:system-map` regenerated 2026-12-15 after this pass; `npm run check:system-map` exit 0 (see `## Phase 5 close — blocked`). Scoreboard re-derived: A1 16 features (8 partial · 8 undocumented; `goal-router` undocumented — no `features/goal-router/docs/design.md`), A2 21 pages (19 conforms, 2 existing diverges), A4 17/17 modules documented; A10 43 documented · 7 partial (the `conventions/frontend` date bump cleared its >6-week review flag). Epic 30 BR/impl leaves stay excluded by generator design (`README.md` + `epic-(24\|41)` READMEs only)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Epic + story docs                      | BR/impl READMEs + 9 stories re-opened 2026-12-15: 30-0…30-5 `completed` (30-2…30-4 DB-verified on the Neon dev branch 2026-12-15; 30-5 `completed` 2026-12-15 after the AC9 re-slice — its M2 additions owned by 30.6/30.7); 30-6…30-8 `planned` (M2 blocked on Epics 35/38 and Story 29-6 → 29-3/29-5 → 34 → 31 → Q11); no unmet AC boxed; `epic-30.md` keeps `status: ratified` with the Phase 5 close-readiness note and the 2026-12-15 re-slice record; area-index rows updated (`docs/business-requirements/README.md`, `docs/issue-implementation/README.md`); Key Commit backfilled 30-1…30-5; PR/Merge TBD; carry-forward recorded in `epic-35/38/40/41/37.md`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `.github/` rules                       | none changed on the `epic-30-goal-based-router` branch — `git diff --name-only main...HEAD -- .github` shows only data registries (`.github/component-registry.json`, `.github/page-inventory.json`, from 30-5); no rule, instruction, skill or agent file changed                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |

**Later on 2026-12-15 (after this Phase 5 pass):** the owner-directed scope transfer (30-6 → Epics
35/38; 30-7 → Epic 29; 30-8 completed for the M1 scope) and the epic close are recorded in
`## Epic close — 2026-12-15`.

## Phase 5 close — blocked (2026-12-15)

> **Preserved history.** This Phase 5 close-readiness pass recorded **NOT CLOSED** at HEAD `5e98b7cd`.
> Later on 2026-12-15 the owner directed the scope transfer (30-6 → Epics 35/38; 30-7 → Epic 29; 30-8
> completed for the M1 scope) and Epic 30 closed — see `## Epic close — 2026-12-15` below. Nothing in
> this section was erased.

**Re-slice record (2026-12-15, after the Phase 5 pass).** Story 30.5 was re-sliced to its M1 scope
and marked `completed`: AC9 originally bundled M2 work blocked on Epics 35/38 and Story 29-6 even
though those additions are already owned by successor stories. Per owner direction (2026-12-15) the
M2 additions stay in the stories that own them — 30.6 AC3 (real preview sample of both loops from
the providers; null provider → honest `EmptyState`) and 30.7 AC1/AC3 (router links to
`/learn/tone-gate` when unpassed; no guard) — and 30.5 AC9 was refined to its verified M1-scope
guarantee (the router is not guarded and no `/learn/tone-gate` link is rendered in M1) and ticked.
**Planning lesson:** a story AC must not bundle blocked work already owned by successor stories —
move it to the owner story. The close verdict is unchanged: **Epic 30 is NOT CLOSED** — Epic AC3 is
M2-gated and 30-6…30-8 remain `planned`/blocked on Epics 35/38 and Story 29-6 (→ 29-3/29-5 → 34 →
31 → Q11).

**Close verdict (Phase 5 pass, 2026-12-15, HEAD `5e98b7cd`): NOT CLOSED — 30-5 was `in-progress` at
this pass and M2 is blocked.** Epic 30 remains `in-progress`; no epic/story/doc status was set to
`completed` and no unmet AC was ticked in this pass. Gates ran on branch
`epic-30-goal-based-router` at HEAD `5e98b7cd`.

**Phase 5 surface table (by name, re-opened 2026-12-15):**

- `docs/architecture.md` — verified current (17 modules incl. `goal-router`; frontend features include
  `features/goal-router` / `GoalRouterPage`; the documented route matches `ROUTE_PATTERNS`).
- `README.md`, `apps/backend/README.md`, `apps/frontend/README.md` — root fixed two stale `Express API`
  claims and gained a Goal Router bullet; backend and frontend READMEs verified current.
- `docs/knowledge-base/` — extracted `practices/single-source-decision-matrix.md`, indexed and
  cross-linked from Stories 30-1/30-3.
- `docs/guides/` — drift fixed in `getting-started/project-overview.md`, `setup/backend-development.md`,
  `conventions/frontend.md`, `design/page-archetypes.md` (`wizard` → `/learn/goal-router`) and
  `testing/known-failures.md` (KF-001/KF-002/KF-004 resolved; KF-005/KF-006 re-measured; KF-009
  added); `operations/secret-inventory.md` reviewed for Epic 30 scope only (no env var or secret
  added; content unchanged — `last-verified: 2026-09-04` not bumped; still `review` in
  `docs/README.md`).
- `docs/coverage.md`, `docs/README.md` — regenerated; `check:system-map` exit 0.
- Epic and story files — BR/impl READMEs, `epic-30.md` (`status: ratified`), area-index rows; at
  this pass 30-0…30-4 `completed`, 30-5 `in-progress`, 30-6…30-8 `planned`; AC3 unticked. **Later
  2026-12-15 re-slice:** 30-0…30-5 `completed` (30-5 after AC9 was refined to the M1-scope
  guarantee); 30-6…30-8 stay `planned`; AC3 still unticked.
- `.github/` rules — none changed (branch diff: only `component-registry.json` and
  `page-inventory.json` data files; no rule/instruction/skill/agent file).

**Tier 2 results (run at HEAD `5e98b7cd`; raw outputs re-captured 2026-12-15 21:42–21:46 at HEAD `95e21b0f`, a docs-only delta; gate table from `.github/skills/quality-gates-tier-2/SKILL.md`):**

| #   | Gate                                               | Result                                                                                                                                                                                                                                                               |
| --- | -------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 6   | Full tests                                         | `npm run test:full` — **exit 0**: frontend 169 files / 1274 tests; backend 84 files / 861 tests (total 253 files / 2135)                                                                                                                                             |
| 7   | Story tests + ledgers                              | `test-storybook` — **exit 0**: 40 files / 158 tests; `check:registry-stories` exit 0 (39 shared); `check:module-boundaries` exit 0; `check:page-inventory` exit 0 (21 entries, 19 conforms, 2 pre-existing diverges)                                                 |
| 8   | Design lint                                        | `design:lint` — **exit 0**                                                                                                                                                                                                                                           |
| 9   | Design audit (parked; foundation measurement kept) | `design-audit:foundation` **exit 0** (0/665 page-anatomy findings); `design-audit` full run **exit 1** — 271 errors / 394 warnings / 665 findings, the exact pre-existing KF-006 baseline (zero goal-router findings)                                                |
| 10  | Backend type-check                                 | `typecheck --workspace=@mandarin/backend` — **exit 0**; root `typecheck` **exit 0**                                                                                                                                                                                  |
| 11  | Frontend audit skill                               | N/A in this docs-only close pass — no production code changed; M1 implementation review + fix re-review (2026-12-15, APPROVED) are recorded in `## Code Review Outcome`; no separate `frontend-audit` skill run is recorded for Epic 30                              |
| 12  | Backend audit skill                                | N/A in this docs-only close pass — no production code changed; M1 implementation review + fix re-review (2026-12-15, APPROVED) are recorded in `## Code Review Outcome`; no separate `backend-audit` skill run is recorded for Epic 30                               |
| 13  | Docs + AC + truth-check                            | `check:system-map` exit 0; `check:doc-links` exit 0 (128 pinned baseline, 0 new, 0 stale, 728 scanned at the Tier 2 run)                                                                                                                                             |
| 14  | Design parity                                      | `check:design-parity` — **exit 0**                                                                                                                                                                                                                                   |
| 15  | Name discipline                                    | `check:spine-parity` — **exit 0**                                                                                                                                                                                                                                    |
| 16  | Class catalog                                      | `check:class-catalog` — **exit 0** (160 classes)                                                                                                                                                                                                                     |
| 17  | Rule surface budget                                | `check:load` — **exit 1, pre-existing** (recorded Epic 29; now KF-009): skill `quality-gates-tier-2` 8,440 B over its registry budget 6,700 B; Epic 30 changed no skill, registry entry or agent-surface file                                                        |
| 18  | Solar parity                                       | `check:solar-parity` — **exit 0**                                                                                                                                                                                                                                    |
| 19  | Content seed validation                            | `validate:radical-content` / `validate:grammar-content` (21 patterns) / `validate:chengyu-content` (55 idioms) — **exit 0**                                                                                                                                          |
| 20  | Custom-property closure                            | `check:closure` — **exit 0**                                                                                                                                                                                                                                         |
| —   | Extra                                              | `format:check` exit 0; `lint` exit 0 (0 errors, 29 pre-existing frontend warnings); `lint:css` exit 0 (6 pre-existing warnings `SandhiDrill.css`); `build` exit 0; `check:commit-message` exit 0 (19 checked); `check:dead-css` exit 0; `check:gate-liveness` exit 0 |

**Tier 2 raw-output provenance (captured 2026-12-15 21:42–21:46, HEAD `95e21b0f`):** Gate 6 →
`logs/gate6-test-full-20261215-214246.log` (frontend 169/1274, backend 84/861, exit 0); Gate 7 →
`logs/gate7-storybook-20261215-214411.log` (40 files / 158 tests), `logs/gate7-registry-stories-20261215-214441.log`
(39 shared PASS), `logs/gate7-module-boundaries-20261215-214441.log`, `logs/gate7-page-inventory-20261215-214442.log`
(21 entries, 19 conforms, 2 diverges); Gate 9 → `logs/gate-design-foundation-20261215-214615.log` (0/665)
and `logs/gate-design-full-20261215-214617.log` (271/394/665, exit 1); Gate 13 →
`logs/gate13-system-map-20261215-214446.log`, `logs/gate13-doc-links-20261215-214449.log` (128 current /
128 baseline, 729 scanned); Gate 17 → `logs/gate-load-20261215-214618.log` (exit 1); Extra →
`logs/gate-build-20261215-214451.log`, `logs/gate-lint-20261215-214523.log` (0 errors, 29 warnings),
`logs/gate-format-check-20261215-214536.log`. `logs/` is gitignored and retention-limited (local working
output only — the durable evidence is the commands plus the pinned baseline in
`.github/doc-links-baseline.json`). Older log files in `logs/` (2026-12-14) are Epic 29 historical logs
(e.g. frontend 162 files / 1226 tests) and are not evidence for this table; gates 8, 10, 14–16, 18–20 and
the Extra commands `lint:css`, `check:commit-message`, `check:dead-css`, `check:gate-liveness` have no
separately captured log file from this pass (their exit-0 results are as reported by the close pass, not
log-verified).

**What is met:**

- Stories 30-0…30-5 `completed` (30-5 after the 2026-12-15 AC9 re-slice); 30-2 migration apply/row
  check and 30-3/30-4 DB integration tests verified on the Neon dev branch 2026-12-15
  (`goal-router.test.ts` 4/4, `learner-track.test.ts` 1/1, progression parity 41/41; app-level read;
  cleanup audit 0 synthetic rows).
- 30-5 M1 wizard surface landed at `/learn/goal-router`: AC1–AC9 verified by code/tests (AC9
  re-sliced 2026-12-15 to the M1-scope guarantee — no guard, no `/learn/tone-gate` link), design
  gate owner-approved 2026-12-15; M2 additions owned by 30.6/30.7.
- Epic AC1 (36-row table test), AC2 (not-sure intent + `goal_router` history row, DB-verified) and
  AC4 (session boundary + switch history, DB-verified) are met.
- Tier 2 green except the two pre-existing reds — Gate 17 `check:load` and the `design-audit` full
  KF-006 baseline; `test-storybook` ran at Tier 2: exit 0, 40 files / 158 tests.
- Practice extracted; guide drift fixed; system map regenerated; carry-forward recorded in the
  receiving epics.

**What is NOT met and why (blocker chain: Epics 35/38 and 29-6 → 29-3/29-5 → 34 → 31 → Q11):**

- **Story 30-5** was `in-progress` at the Phase 5 pass; re-sliced 2026-12-15 and now `completed`
  (AC9 refined to the M1-scope guarantee, no M2 additions owned here). The design-gate
  post-implementation browser capture of `/learn/goal-router` remains pending for Story 30.8.
- **Epic AC3** is unticked — the real preview sample needs Epics 35/38 preview providers (Story
  30.6, M2); M1 renders an honest `EmptyState` only.
- **30-6** `planned` — blocked on Epics 35/38 exposing preview providers (`useLoopPreviews` returns
  both `null` in M1; no preview endpoint in `ROUTE_PATTERNS`).
- **30-7** `planned` — blocked on Story 29-6 `/learn/tone-gate` (planned) and real pass state from
  29-3/29-5, themselves blocked on 34 → 31 → Q11.
- **30-8** `planned` (partially M1, fully M2) — no verification artifact exists yet; the artifact
  must not claim AC3 before the real preview providers exist.
- **Docs debt carried:** `apps/frontend/src/features/goal-router/docs/design.md` does not exist
  (coverage A1 lists `goal-router` as undocumented); optional typing narrowing
  `GuestGoalChoice.syllabusPreference` (`string | null`) is deferred (M1 re-review LOW).

**Decision needed:** none for this pass — resume 30-6 when Epics 35/38 expose preview providers, and
30-7 when Story 29-6 lands; write the 30-8 verification artifact with the browser capture then.

## Epic close — 2026-12-15

**Epic 30 closed 2026-12-15** on the M1 scope after the owner-directed scope transfer — owner
instruction (2026-12-15): "move the scope to a better home (other epic), so we can close epic 30".
This section supersedes the Phase 5 "NOT CLOSED" verdict above (preserved as history).

**Scope transfer (recorded 2026-12-15):**

- **Story 30.6 (preview-both-loops real sample + provider seam) → Epics 35 & 38** — `status:
deferred` in the Epic 30 pack (ACs unticked with a pointer). Epic 35 owns the `LoopPreview`
  provider contract, the read-only proposed `GET /v1/goal-router/preview` endpoint/wiring, the
  `standard_hsk` provider and the goal-router preview step consuming real providers (replacing the
  M1 `useLoopPreviews` null seam); Epic 38 owns the `fast_casual` provider. Recorded with the AC
  summary in `## Incoming from Epic 30 (recorded 2026-12-15)` in `docs/planning/epics/epic-35.md`
  and `docs/planning/epics/epic-38.md`.
- **Story 30.7 (post-gate flow wiring) → Epic 29** — `status: deferred` in the Epic 30 pack (ACs
  unticked with a pointer). Owner-approved Q10 option C1 (2026-12-15): UX sequencing only, no router
  guard. Recorded in `docs/planning/epics/epic-29.md` `## Incoming from Epic 30 (recorded
2026-12-15)` and cross-referenced in the Story 29.6 BR + implementation docs (29-6 stays
  `planned`; no 29-6 AC ticked).
- **Story 30.8 (Epic 30 verification artifact) → completed here** for the M1-delivered evidence —
  the record is
  [`story-30-8-epic-30-verification-artifact.md`](story-30-8-epic-30-verification-artifact.md)
  (surviving record; `verification-artifacts/epic-30-goal-based-router.md` is the local gitignored
  copy).
- **Epic AC3 amended 2026-12-15** in `docs/planning/epics/epic-30.md` and the BR pack to the M1
  read-only preview scope (original text preserved): preview mode is read-only and returns without
  writing `track` (honest `EmptyState` via the `useLoopPreviews` seam; no POST, no storage write);
  the real sample of both loops is carried to Epics 35/38.

**Close record (2026-12-15):** all 4 ACs verified for the delivered scope — AC1/AC2/AC4 verified
2026-12-15 (36-row matrix 30 `standard_hsk` / 6 `fast_casual`, DB-verified on the Neon dev branch
2026-12-15: `goal-router.test.ts` 4/4, `learner-track.test.ts` 1/1, `quiz-progression-parity`
41/41; `goalObjective: "not_sure"`, `track: "standard_hsk"`, history `source: "goal_router"`);
AC3 verified for its M1 read-only preview scope (RTL preview/back no decision POST, no storage
write; `useLoopPreviews` both `null` with no network call; honest `EmptyState`; commit → one POST +
one `goal_router` history row) with the real-sample scope transferred. Stories: 30-0…30-5 and 30-8
`completed`; 30-6 and 30-7 `deferred` (moved). Tier 2 gates recorded on 2026-12-15; pre-existing
reds remain KF-006 (`design-audit` full baseline 271 errors / 394 warnings / 665 findings, zero
goal-router findings) and KF-009 (`check:load` Gate 17). The design-gate post-implementation
browser capture of `/learn/goal-router` was **not captured** — recorded honestly as a known
limitation/close note; no capture is claimed. `docs/planning/epics/epic-30.md` keeps `status:
ratified` (final Status block: Closed 2026-12-15); BR and implementation READMEs are `status:
completed`; area-index rows updated; `npm run generate:system-map` regenerated `docs/README.md` and
`docs/coverage.md`.

**Carry-forward:** moved scope recorded in the receiving files (`epic-35.md`, `epic-38.md`,
`epic-29.md` and the Story 29.6 BR + impl); remaining docs debt — no
`apps/frontend/src/features/goal-router/docs/design.md` (the Epic 30 design spec carries the design
record); optional typing narrowing `GuestGoalChoice.syllabusPreference` (`string | null`) deferred
(M1 re-review LOW); design-gate browser capture of `/learn/goal-router` not captured. **Explicit
ownership (recorded 2026-12-15):** these three residual items remain **unowned** — browser capture
(known limitation, not captured, no later owner); `features/goal-router/docs/design.md` (docs debt,
no later owner; the Epic 30 design spec carries the design record); optional
`GuestGoalChoice.syllabusPreference` narrowing to `GoalSyllabusPreference | null` (optional typing
fix, M1 re-review LOW, no later owner). Q7 deferred settings surface ownership is recorded in
`epic-37.md` (owner) and `epic-46.md` (consumer) (2026-12-15).
