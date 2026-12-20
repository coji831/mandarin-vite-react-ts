---
purpose: "Epic 30 design spec — dependency verdict, 12 premise corrections, measured state, slice/milestone roadmap, the goal-router wizard design brief (archetype wizard, focus, wizard measure, provenance none), decision matrix, data/API contract, preview contract, 12 owner-approved decisions (2026-12-15), the Phase 2 design gate (owner-approved 2026-12-15), the M1 implementation notes and the 2026-12-15 scope transfer / epic close"
status: completed
last-verified: 2026-12-15
type: implementation
audience: agents
---

# Epic 30 design spec: Goal-Based Router

> **Source:** BM-4 dual-path shape ([`business-model.md`](../../business/business-model.md)) + Epic 30
> ACs 1–4 ([`epic-30.md`](../../planning/epics/epic-30.md)) + investigator findings (2026-12-15) +
> architect plan and design brief (2026-12-15).
> **BR Reference:** [`docs/business-requirements/epic-30-goal-based-router/README.md`](../../business-requirements/epic-30-goal-based-router/README.md)
> **Status:** completed — **Epic 30 closed 2026-12-15** on the M1 scope after the owner-directed
> scope transfer (30-6 → Epics 35/38; 30-7 → Epic 29; 30-8 completed for the M1 evidence). Slice 0
> (docs) completed 2026-12-15; M1 (30-0…30-5) `completed` 2026-12-15 (30-2…30-4 DB-verified on the
> Neon dev branch 2026-12-15; 30-5 `completed` 2026-12-15 after the AC9 re-slice); 30-6 and 30-7
> `deferred` (moved); 30-8 `completed` 2026-12-15. **12 owner
> decisions are APPROVED (2026-12-15, owner approved the recommended default — owner: "approve with
> the recommendation").** Phase 2 design gate owner-approved 2026-12-15 (see the "Phase 2 design
> gate — component set and states" section at the end). **Preserved history (before the scope
> transfer):** "Epic 30 is NOT CLOSED (AC3 M2-gated; 30-6…30-8 unbuilt)."

---

## Dependency verdict — SLICE (M1 now, M2 blocked)

> **Scope transfer (recorded 2026-12-15):** the blocked M2 scope was moved to its natural owners —
> 30.6 → Epics 35/38, 30.7 → Epic 29 — and 30.8 completed for the M1 evidence, so **Epic 30 closed
> 2026-12-15**. The verdict below is preserved as the 2026-12-15 pre-transfer record.

Epic 30 cannot close today. Epic 27's track substrate is landed, but Epic 28 carries no preview
content, the loops (Epics 35/38) are unbuilt, and Epic 29's gate surface (`/learn/tone-gate`, Story
29-6) is still `planned`. The epic is therefore sliced into **M1** (implementable now on Epic 27's
substrate) and **M2** (blocked on Epics 35/38 and Story 29-6 / 29-3 / 29-5).

| Dependency                       | Measured state (2026-12-15)                                                                                                                                                                                                                                                                                                                                                                                                                                                     | Implication for Epic 30                                                                                                                                                                                                 |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Epic 27 — track substrate**    | **Landed.** `PhaseGate.track String?` (`schema.prisma:279`), append-only `LearnerTrackHistory` (`:312-321`), `LEARNING_TRACKS` / `TRACK_SOURCES` / `isLearningTrack` (`packages/shared-constants/src/learning-tracks.js:12-36`), `LearnerTrackService.setTrack` as the only writer (`apps/backend/src/modules/progression/services/LearnerTrackService.ts:42-62`), exported from `ProgressionModule` (`nest/progression.module.ts:59`). No route reads or writes `track` today. | **Unblocks M1.** 30 writes through the service with `source: "goal_router"`. No track endpoint exists, so 30 must add the goal-router API and document the phase-gate payload.                                          |
| **Epic 28 — dataset**            | **No preview content.** Dataset-only, `UI: none` (`docs/planning/epics/epic-28.md:97`); BR records "no surfaces" (`docs/business-requirements/epic-28-hsk-dataset/README.md:160`); impl: "There is no design gate / preview" (`docs/issue-implementation/epic-28-hsk-dataset/README.md:33`).                                                                                                                                                                                    | **Does not unblock AC3.** The epic's "needs 28 (preview content)" premise is withdrawn.                                                                                                                                 |
| **Epic 29 — tone gate**          | Substrate landed (29-0/29-1/29-2/29-4): `toneGatePassed` / `toneGatePassedAt`, `GATE_THRESHOLDS.TONE_GATE_MIN_CORRECT_PAIRS = 16`, `RequireToneGateGuard`, `TONE_GATE_REQUIRED`, guest token, `GET /v1/tone-gate/drills` (`ROUTE_PATTERNS:36`) and `GET /v1/tone-gate/status` (`:37`). **No `/learn/tone-gate` route** (Story 29-6 `planned`, M2); 29-3/29-5 blocked on **34 → 31 → Q11**.                                                                                      | **Does not block M1.** The router is not a study queue and is not guarded (BM-3's lock is narrow). Post-gate link/navigation verification is **M2, Story 30.7**.                                                        |
| **Epics 35 / 38 — loops**        | Unbuilt. They read `track` (`docs/planning/epics/epic-35.md:25,66`; `epic-38.md:21`); their dependency lines do not list 30 (`epic-35.md:74`; `epic-38.md:44`).                                                                                                                                                                                                                                                                                                                 | **Block AC3's real preview (M2, Story 30.6).** They should each expose a read-only preview provider (or a shared `LoopPreview` seam) that 30 consumes.                                                                  |
| **Epic 37 — speaking guardrail** | Reads `weeklyStudyHours` from 30; default 2 h (`docs/planning/epics/epic-37.md:39,47`).                                                                                                                                                                                                                                                                                                                                                                                         | **30 must store and expose `weeklyStudyHours`** from M1 so 37 can consume it.                                                                                                                                           |
| **Epic 41 — path-switch bridge** | Unidirectional in v1 (Fast Casual → Standard HSK); reverse is post-v1 EXP-02 (`docs/planning/epics/epic-41.md:14`).                                                                                                                                                                                                                                                                                                                                                             | **Blocks a clean "changeable later" story.** Q6 approved 2026-12-15: router re-run allowed either way at record level; Fast Casual → Standard routes through 41's bridge when available; reverse bridge post-v1 EXP-02. |
| **Epic 40 — pivot**              | Branches on `track` (`docs/planning/epics/epic-40.md`); its dependency line does not list 30.                                                                                                                                                                                                                                                                                                                                                                                   | Reads the same `track` written here; no direct block on 30.                                                                                                                                                             |

**Implementable now (M1):** decision matrix/constants + table tests; additive storage migration +
shared types + OpenAPI; goal-router API through `LearnerTrackService.setTrack`; guest/session
semantics; wizard surface with questions, "not sure" option, certification-gated syllabus field and
confirm/commit; preview step wired to a provider seam with an honest no-content state.
**Blocked (M2):** real preview sample of both loops (AC3), post-gate navigation/link wiring, and the
final epic verification artifact covering those.

## Premise corrections (applied to `docs/planning/epics/epic-30.md` on 2026-12-15)

Status stays `ratified`; `last-verified` bumped to 2026-12-15.

| #   | Location                                  | Premise before                                                                                        | Problem                                                                                                                                                                                                                                                                                                                                                                                                     | Correction applied                                                                                                                                                                                                                                                                                                                         |
| --- | ----------------------------------------- | ----------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | UI scope                                  | "Needs spine's `Stepper`; the choices are `RadioGroup` and `Box`."                                    | `Stepper` exists in spine-react 0.10.0 (`index.d.ts:1171`) but is not re-exported by `apps/frontend/src/shared/components/index.tsx` nor in `.github/component-registry.json`; wizard YAML §13 composes `ProgressBar`; Epic 29's design gate (owner-approved 2026-12-14) resolved `ProgressBar` over `Stepper`.                                                                                             | Replaced with: `wizard` archetype (`focus`, measure `wizard` 720px); step position = `ProgressBar` + step-position text (`PageHeader` eyebrow "Step N of 4" + live region); `RadioGroup` + `Box variant="dark"`; registry components only; do not adopt or re-export spine `Stepper`.                                                      |
| 2   | Close criteria                            | "Storybook-first wizard"                                                                              | Page/feature stories are retired; Storybook is shared-component stories only (`.github/page-inventory.json:3`; `.github/instructions/storybook-production-alignment.instructions.md:8-9`).                                                                                                                                                                                                                  | Replaced with: "shared-component stories only (no page/feature story); surface state matrix via RTL integration + a11y; Tier 1 + Tier 2; verification artifact with the full 36-row decision matrix and the preview-does-not-commit test."                                                                                                 |
| 3   | Dependencies                              | "needs 27 (`track`), 28 (preview content) and 29 (the router runs after the gate)"                    | Epic 28 is `UI: none` and has no preview content; loops 35/38 are unbuilt; no preview endpoint exists; Epic 29 has substrate but no `/learn/tone-gate` route; 29-3/29-5 blocked on 34 → 31 → Q11.                                                                                                                                                                                                           | Corrected to: needs 27 (landed); 29 for post-gate sequencing (router not guarded; wiring M2 on 29-6); 35/38 for real preview content (AC3, M2); "28 (preview content)" removed; gated milestones M1/M2 added.                                                                                                                              |
| 4   | Missing section                           | No `## Incoming from Epic 29`                                                                         | Story 29-0 asserts an `Incoming from Epic 29` section recorded 2026-12-14 in each receiving epic; `epic-35.md` and `epic-38.md` have it; `epic-30.md` did not.                                                                                                                                                                                                                                              | Added `## Incoming from Epic 29 (recorded 2026-12-14)`: gate substrate landed; route `/learn/tone-gate` is 29-6 (planned, M2); 29 = gate surface, 30 = goal router linking to it; guard applies to study queues only; 29-3/29-5 blocked on 34 → 31 → Q11; Epic 30 must not guard the router.                                               |
| 5   | Boundary — IN                             | "Syllabus preference (HSK 2.0 / 3.0) surfaced only when certification is chosen, defaulting to 3.0."  | Modelled values are `HSK_SYLLABUSES = { HSK_2025: "2025", HSK_2021_DRAFT: "2021-draft" }`, default `"2025"` (`packages/shared-constants/src/hsk-word-counts.js:19-24`); no HSK 2.0 is modelled (research records HSK 2.0 counts 150/300/600/1200/2500/5000 — `docs/business/research/research-findings-2026.md:142`); the flag is env-only at backend module load (`apps/backend/src/config/hsk.ts:12-20`). | Rewritten to the modelled editions and owner decision: default `"2025"` (HSK 3.0); only values from `HSK_SYLLABUSES` are offered; HSK 2.0 is not modelled and must not be presented as a selectable option unless the owner approves adding it; per-learner storage is new; Epic 46 consumes the per-learner preference, not the env flag. |
| 6   | Boundary — IN                             | "Changeable later: … Re-running it is the same operation as 41's track change minus the bridge work." | Epic 41 is unidirectional in v1 (`epic-41.md:14`); Story 27-3 BR rule 4 leaves "whether returning to `fast_casual` is offered" to Epic 30 (`story-27-3-learner-track-and-history.md:60-62`). Tension unresolved.                                                                                                                                                                                            | Added an explicit owner decision item (Q6; APPROVED 2026-12-15 — owner approved the recommended default): re-run allowed either way at record level; Fast Casual → Standard routes through 41's bridge when available; reverse bridge remains post-v1 EXP-02.                                                                              |
| 7   | Boundary — IN / Incoming from Epic 27     | "Writes `track` and `weeklyStudyHours`; the switch history starts here."                              | `weeklyStudyHours` exists nowhere in schema/API/shared types; `LearnerTrackHistory` already exists from Epic 27; `setTrack` defaults `source = "manual"` (`LearnerTrackService.ts:45`; `setTrack` starts `:42`); the service is exported from `ProgressionModule`, not the module barrel.                                                                                                                   | Annotated: `weeklyStudyHours` requires a new additive field + API; `track` must be written via `LearnerTrackService.setTrack(userId, track, TRACK_SOURCES.GOAL_ROUTER)`; source-default trap and transaction/atomicity note added to `Incoming from Epic 27`; `GET /v1/progression/phase-gate` currently returns `track` undocumented.     |
| 8   | Rough AC 3                                | "Preview mode renders a real sample of both loops and returns without writing `track`."               | No preview content source exists; loops 35/38 unbuilt; Epic 28 has no preview.                                                                                                                                                                                                                                                                                                                              | AC3 kept but recorded as **M2-gated on Epics 35/38 preview providers**; honest interim state (no fake preview); preview-does-not-commit specified as read-only GET + no write + explicit commit boundary.                                                                                                                                  |
| 9   | UI scope                                  | "resolves at BR against spine"                                                                        | Resolved by this design brief/design spec.                                                                                                                                                                                                                                                                                                                                                                  | UI scope now references this design spec for the resolved component set and route; states no new component and no spine change.                                                                                                                                                                                                            |
| 10  | Front matter / Boundary — IN              | `last-verified: 2026-12-12`; `UI-FIX-01` cited with no definition in repo                             | Date predates the 27/29 incoming notes and the Epic 29 design gate; `UI-FIX-01` has no source in the tree.                                                                                                                                                                                                                                                                                                  | `last-verified` bumped to 2026-12-15; `UI-FIX-01` noted as an external pack reference not present in the repository (behaviour stands as stated; source unverified).                                                                                                                                                                       |
| 11  | Dependencies / Blocks                     | "Blocks: 35, 37, 38 read `track`; 40 and 41 branch on it."                                            | Epic 35/38/40 dependency lines do not list 30 (only 37 does — `epic-37.md:47`).                                                                                                                                                                                                                                                                                                                             | Recorded the cross-reference gap in the epic: 35/38/40 consume `track`/`weeklyStudyHours`; an `Incoming from Epic 30` cross-reference should be recorded in those epics at their next docs pass.                                                                                                                                           |
| 12  | Plan residual note (`epics-25-49.md:308`) | "studied-item" definition (Q3/G3) flagged as a pre-epic-30 need / one-line BR-time item               | Not a router dependency; feature-validation records G3 as needed before Epic 42 (`docs/business/research/feature-validation-2026.md:89,156`).                                                                                                                                                                                                                                                               | Carried as a one-line BR-time note in the BR README: recommended not an Epic 30 blocker; a 42-facing definition.                                                                                                                                                                                                                           |

## Measured state (2026-12-15)

| Fact                       | Measured state                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | Evidence                                                                                                                                                   |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Backend modules            | **16** at the 30-0 baseline (17 after Story 30-3 added `goal-router`): audio, auth, characters, chengyu, foundations, grammar, health, mnemonics, phonetic-clusters, progression, quiz, radicals, readers, review, tone-gate, words — no `goal-router` module at the baseline                                                                                                                                                                                                                                     | `apps/backend/src/modules/` listing                                                                                                                        |
| Frontend features          | **15** at the 30-0 baseline (16 after Story 30-5 added `goal-router`): auth, character-hub, chengyu, dashboard, foundations, grammar, lexical-hub, library, phonetic-clusters, progress, quiz, radicals, readers, review, word-hub — no goal-router feature at the baseline                                                                                                                                                                                                                                       | `apps/frontend/src/features/` listing                                                                                                                      |
| Prisma learner record      | `PhaseGate` (`schema.prisma:273-307`): `track String?` (`:279`), `toneGatePassed` (`:290`), `toneGatePassedAt` (`:291`). `LearnerTrackHistory` (`:312-321`): append-only, `source @default("manual")` (`:317`). At the 30-0 baseline none of `weeklyStudyHours`, `syllabusPreference`, `goalObjective`, `goalHorizon` or `handwritingTolerance` existed; Story 30-2 added them at `:282-286`; no `LearnerGoal` model                                                                                              | `apps/backend/prisma/schema.prisma`                                                                                                                        |
| Track constants            | `LEARNING_TRACKS` (`:12-15`), `LEARNING_TRACK_VALUES` (`:18`), `TRACK_SOURCES` = `goal_router` / `manual` / `migration` (`:21-25`), `TRACK_SOURCE_VALUES` (`:28`), `isLearningTrack` (`:34-36`)                                                                                                                                                                                                                                                                                                                   | `packages/shared-constants/src/learning-tracks.js`                                                                                                         |
| Track service / repository | `LearnerTrackService.getTrack` (`:27`), `getHistory` (`:31`), `setTrack(userId, track, source = TRACK_SOURCES.MANUAL)` (`:42-62`; default source `:45`) — validates closed set + source before any write. `LearnerTrackRepository.setTrack` (`:65`) runs one `prisma.$transaction` (`:71`). Exported from `ProgressionModule` (`nest/progression.module.ts:59`); at measurement not in the module barrel (`index.ts:20-21`) — Story 30-3 added the barrel export (`index.ts:24`; block `:22-25`)                  | `apps/backend/src/modules/progression/`                                                                                                                    |
| Shared `PhaseGate` type    | `track?: LearningTrack \| null` (`:62`, typed since Story 30-1; `:20` untyped string at the 30-0 baseline), `toneGatePassed?` (`:84`), `toneGatePassedAt?` (`:86`), five goal fields (`:68-73`); `isPhaseGate` unchanged                                                                                                                                                                                                                                                                                          | `packages/shared-types/src/index.ts:55-102`                                                                                                                |
| `ROUTE_PATTERNS`           | `progressionPhaseGate: "/v1/progression/phase-gate"` (`:19`, GET `@Get("phase-gate")` `progression-nest.controller.ts:147`, PUT `@Put("phase-gate")` `:202`), `toneGateDrills: "/v1/tone-gate/drills"` (`:36`, GET), `toneGateStatus: "/v1/tone-gate/status"` (`:37`, GET). At the 30-0 baseline: no goal-router, track or preview route. Current (2026-12-15): Story 30-3 added `goalRouterDecisions: "/v1/goal-router/decisions"` (`:38`, `POST` — documented at design-spec `:434`); no track or preview route | `packages/shared-constants/src/index.js`                                                                                                                   |
| OpenAPI drift              | _Pre-M1 baseline (2026-12-15, before Story 30-2):_ `/v1/progression/phase-gate` (`apps/backend/src/shared/docs/openapi.yaml:623`) GET 200 schema was a bare `type: object` (`:637-638` — now the `/v1/auth/logout` response schema); `track` and `toneGatePassed` were undocumented. _Resolved by Story 30-2:_ `PhaseGate` schema at `:141`, GET/PUT refs at `:835`/`:868`, path `:820`                                                                                                                           | `openapi.yaml`                                                                                                                                             |
| Frontend routes            | At the 30-0 baseline `paths.ts` lists `learn/*` (foundations, foundations/reference, radicals, grammar, phonetic-clusters, readers, chengyu), `practices/*`, `progress`, `profile`, `settings`, `auth/*` — no goal-router, tone-gate or onboarding constant; `LearnRoutes.tsx` has no tone-gate route. Current (2026-12-15): Story 30-5 added `learn_goal_router` (`paths.ts:32`, exported `:56`) and `LearnRoutes.tsx:54` mounts `goal-router`; still no tone-gate or onboarding constant/route                  | `apps/frontend/src/shared/constants/paths.ts`                                                                                                              |
| Page inventory             | At the 30-0 baseline **1** wizard entry: `/learn/foundations` (`FoundationsPage`, `wizard`/`focus`, `conforms`); no `/learn/goal-router`, no `/learn/tone-gate`. Current (2026-12-15): Story 30-5 added `/learn/goal-router` (`.github/page-inventory.json:305`, `GoalRouterPage`, `wizard`/`focus`, `conforms`); **21** entries (19 conforms, 2 diverges); still no `/learn/tone-gate`                                                                                                                           | `.github/page-inventory.json`                                                                                                                              |
| Component registry         | **46** components; all 18 components named in §5 exist in the registry. `Stepper` is **not** in the registry; `BlueprintStepper` is a local, unregistered component                                                                                                                                                                                                                                                                                                                                               | `.github/component-registry.json`                                                                                                                          |
| Spine                      | spine-react 0.10.0 ships `Stepper` (`index.d.ts:1171`); `apps/frontend/src/shared/components/index.tsx` does not re-export it                                                                                                                                                                                                                                                                                                                                                                                     | `apps/frontend/package.json:25`, `shared/components/index.tsx`                                                                                             |
| Wizard archetype           | §13: mode `focus`, spine 720px, chrome rail collapsed / top-bar recessed, composition `stepper: ProgressBar`, `step: Box variant="dark"`, `field: Input                                                                                                                                                                                                                                                                                                                                                           | RadioGroup                                                                                                                                                 | Dropdown`, `pages: none yet` | `docs/guides/design/page-archetypes.md` §13 |
| Storybook rule             | Shared-component stories are component contracts; "no page stories, no feature stories"                                                                                                                                                                                                                                                                                                                                                                                                                           | `.github/instructions/storybook-production-alignment.instructions.md:8-9`; `.github/page-inventory.json:3`                                                 |
| HSK syllabuses             | `HSK_SYLLABUSES` = `"2025"` (default) and `"2021-draft"`; no HSK 2.0 model. Backend `HSK_SYLLABUS` env flag resolves once at module load; no consumer today (Epic 46 later)                                                                                                                                                                                                                                                                                                                                       | `packages/shared-constants/src/hsk-word-counts.js:19-24`; `apps/backend/src/config/hsk.ts:12-20`                                                           |
| Goal state storage         | At the 30-0 baseline `weeklyStudyHours`, syllabus preference and "not sure" intent existed nowhere in schema, API, shared types or OpenAPI. Current (2026-12-15): Story 30-2 added the five goal fields to `PhaseGate` (`schema.prisma:282-286`), shared types (`packages/shared-types/src/index.ts:68-73`) and OpenAPI (`openapi.yaml:176-210` PhaseGate, `:311-324` decision response); Story 30-3 `POST /v1/goal-router/decisions` writes them; `/settings` and `/profile` remain placeholders                 | `schema.prisma`; `packages/shared-types/src/index.ts`; `openapi.yaml`; `apps/backend/src/modules/goal-router/`; `apps/frontend/src/pages/SettingsPage.tsx` |
| Preview content            | None. No preview/sample/loop endpoint or data source; only `previewExample` on grammar/chengyu list summaries (not loop previews)                                                                                                                                                                                                                                                                                                                                                                                 | `ROUTE_PATTERNS`; module/feature listings                                                                                                                  |
| Epic 29 gate route         | `/learn/tone-gate` owner-approved (Epic 29 design gate, 2026-12-14); Story 29-6 `planned`; not in `paths.ts` or page inventory                                                                                                                                                                                                                                                                                                                                                                                    | `docs/issue-implementation/epic-29-shared-pinyin-tone-gate/design-spec.md`; `paths.ts`                                                                     |

## Slice and milestone roadmap

**Slice 0 — COMPLETED 2026-12-15 (30-0):**

- **30.0** — BR pack + story docs + this design spec + the 12 premise corrections applied to
  `docs/planning/epics/epic-30.md` + `Incoming from Epic 29 (recorded 2026-12-14)` + 12 owner
  decisions recorded and approved 2026-12-15 with the recommended defaults. Docs only; no production
  code.

**Slice 1 — M1 Router engine, commit path and wizard surface (COMPLETED 2026-12-15 — Q8 approved
2026-12-15; 30-0…30-5 completed):**

- **30.1** — COMPLETED 2026-12-15 (`1a9bdfaa`) — decision matrix, option constants, timeline → hours
  table, `decideGoal`, validation in one pure shared module; shared types; exhaustive 36-row table
  test (Q1/Q2/Q3 approved 2026-12-15).
- **30.2** — COMPLETED 2026-12-15 (`ce904559`) — additive storage migration on `PhaseGate`; shared
  `PhaseGate` type fields; OpenAPI for the phase-gate payload and the proposed goal-router
  endpoints (Q4 approved 2026-12-15, option A1). DB-verified on the Neon dev branch 2026-12-15:
  migration applied, columns nullable, 6/6 existing rows null.
- **30.3** — COMPLETED 2026-12-15 (`71e521a2`, fix `2174e7f5`) — goal-router backend
  module/controller/service; validates + recomputes the matrix; calls
  `LearnerTrackService.setTrack(userId, track, "goal_router", goalProfile)` as sole writer (single
  transaction); same-value no-op; history row; `ROUTE_PATTERNS` + OpenAPI; unit + DB integration
  tests (opt-in `RUN_DB_WRITE_TESTS=1`). DB-verified on the Neon dev branch 2026-12-15:
  `goal-router.test.ts` 4/4, `learner-track.test.ts` 1/1, progression parity 41/41; app-level read;
  cleanup audit 0 synthetic rows.
- **30.4** — COMPLETED 2026-12-15 (`a64d0643`, fix `887e2d7c`) — guest session-local choice +
  sign-in handoff; registered read path via `GET /v1/progression/phase-gate` / `usePhaseGate`
  (Q5 approved 2026-12-15, option (a)). AC4 DB evidence verified on the Neon dev branch 2026-12-15.
- **30.5** — COMPLETED 2026-12-15 (`06ce36f3`, fix `ea3c6f03`) — `/learn/goal-router` route +
  page-inventory entry + `paths.ts`; wizard archetype, focus, wizard measure; four steps;
  shared-component stories only; RTL + a11y state matrix; `ProgressBar` + step text; preview step
  wired to the provider seam with an honest `EmptyState`; commit CTA → API; guest `GuestUpsell`
  (Q7/Q8 approved 2026-12-15). **Re-slice (2026-12-15):** AC9 originally bundled M2 work blocked on
  Epics 35/38 and Story 29-6; per owner direction the M2 additions stay in the stories that own
  them (30.6 AC3 real preview sample; 30.7 AC1/AC3 `/learn/tone-gate` link + no guard) and AC9 was
  refined to the verified M1-scope guarantee (no router guard, no `/learn/tone-gate` link in M1)
  and ticked; AC1–AC9 verified. Planning lesson: a story AC must not bundle blocked work already
  owned by successor stories — move it to the owner story. Browser capture pending Story 30.8.

**Slice 2 — M2 scope transferred 2026-12-15 (preview, gate integration, verification — 30-6 → Epics
35/38; 30-7 → Epic 29; 30-8 COMPLETED here for the M1 evidence):**

- **30.6** — DEFERRED (2026-12-15) — moved to **Epics 35/38** (`status: deferred` in the Epic 30
  pack; ACs unticked with a pointer). Epic 35 owns the `LoopPreview` contract, the read-only proposed
  `GET /v1/goal-router/preview` endpoint/wiring, the `standard_hsk` provider and the preview step
  consuming real providers (replacing the M1 `useLoopPreviews` null seam); Epic 38 owns the
  `fast_casual` provider. Recorded in `## Incoming from Epic 30 (recorded 2026-12-15)` in
  `docs/planning/epics/epic-35.md` and `epic-38.md`.
- **30.7** — DEFERRED (2026-12-15) — moved to **Epic 29** (`status: deferred`; ACs unticked with a
  pointer). Owner-approved Q10 C1: UX sequencing only, no router guard — gate pass CTA links to
  `/learn/goal-router` when `track` is null; router links to `/learn/tone-gate` when unpassed once
  Story 29-6 lands; `GET /v1/tone-gate/status` read; no new route; no redirect loops; blocked on
  29-6 and 29-3/29-5 → 34 → 31 → Q11. Recorded in `docs/planning/epics/epic-29.md` and
  cross-referenced in the Story 29.6 BR + impl docs.
- **30.8** — COMPLETED 2026-12-15 (M1 evidence; ACs re-scoped 2026-12-15): verification-artifact
  record — full 36-row matrix, M1 preview-does-not-commit, session-boundary + `goal_router` history,
  not-sure intent, guest semantics, a11y/RTL evidence, premise-correction doc check; the
  real-provider preview evidence is carried to Epics 35/38. Record:
  [`story-30-8-epic-30-verification-artifact.md`](story-30-8-epic-30-verification-artifact.md).

**AC mapping (Epic 30 ACs 1–4):**

| Epic AC                                                                                                        | Stories                                  | Notes                                                                                                                                                                                                              |
| -------------------------------------------------------------------------------------------------------------- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **AC1 — deterministic matrix, table test**                                                                     | 30.1, 30.3, 30.5, 30.8                   | Green in M1.                                                                                                                                                                                                       |
| **AC2 — "not sure" → Standard HSK, labelled changeable, intent written**                                       | 30.1, 30.2, 30.3, 30.5, 30.8             | Green in M1.                                                                                                                                                                                                       |
| **AC3 — preview is read-only, returns without writing `track`; real sample moved to Epics 35/38 (2026-12-15)** | 30.5, 30.8 (30.6 deferred → Epics 35/38) | **Verified for the M1 read-only preview scope** (honest `EmptyState` via `useLoopPreviews`, no POST, no storage write); the real sample is carried to Epics 35/38. Do not claim the real sample with fake content. |
| **AC4 — chosen track survives a session boundary, appears in switch history**                                  | 30.2, 30.3, 30.4, 30.5, 30.8             | Green in M1 for registered learners; DB-verified on the Neon dev branch 2026-12-15.                                                                                                                                |

**Re-slice note (2026-12-15):** Story 30.5 is `COMPLETED` (M1) — its AC9 was refined to the verified
M1-scope guarantee (the router is not guarded and no `/learn/tone-gate` link is rendered in M1) and
ticked; the M2 additions formerly bundled there are owned by the successor stories — 30.6 AC3 (real
preview sample of both loops from the providers; null provider → honest `EmptyState`) and 30.7
AC1/AC3 (router links to `/learn/tone-gate` when unpassed; gate pass CTA links to
`/learn/goal-router` when `track` is null; no guard).

**Scope transfer + close (recorded 2026-12-15):** owner instruction — "move the scope to a better
home (other epic), so we can close epic 30". 30.6 → Epics 35/38 (`deferred`), 30.7 → Epic 29
(`deferred`), 30.8 `COMPLETED` here for the M1 evidence. Epic AC3 was amended to the M1 read-only
preview scope (original text preserved in `docs/planning/epics/epic-30.md`), and **Epic 30 closed
2026-12-15**. _Preserved history (before the scope transfer): "30.6 and 30.7 stay `PLANNED`,
M2-blocked on Epics 35/38 and Story 29-6 respectively; Epic AC3 remains M2-gated and Epic 30 is NOT
CLOSED."_

## Design Brief (Product → UIUX Designer handoff)

```
archetype: wizard
mode: focus
measure: wizard (720px)
chrome: rail collapsed (icon rail), top-bar recessed, step position in the top bar;
        fixed shell, one step visible at a time, inner scroll
provenance: none (in-repo exemplars only — no External Borrowing Protocol entry)
route: /learn/goal-router (APPROVED 2026-12-15 — Q7; separate settings card deferred)
```

**Provenance note:** no external borrow. In-repo exemplars: the existing conforming `FoundationsPage`
at `/learn/foundations` (`wizard`/`focus` in `.github/page-inventory.json`) and Epic 29's gate wizard
design spec (`docs/issue-implementation/epic-29-shared-pinyin-tone-gate/design-spec.md`). Any external
pattern must pass the External Borrowing Protocol and be recorded here. `provenance: none`.

**Design gate status:** the Phase 2 design gate was **owner-approved 2026-12-15** (see the "Phase 2
design gate — component set and states" section at the end); the 12 owner decisions in §11 are APPROVED
(2026-12-15, owner approved the recommended default).

### 1. Surface(s) and routes

- **Primary surface — Goal Router wizard:** route `/learn/goal-router` (APPROVED 2026-12-15 — Q7),
  `archetype: wizard`, `mode: focus`, `measure: wizard` (720px), chrome
  rail collapsed / top-bar recessed. **Landed in 30.5 (2026-12-15):** page component `GoalRouterPage`
  (`apps/frontend/src/pages/learn/goal-router/GoalRouterPage.tsx`), route constant `learn_goal_router`
  (`apps/frontend/src/shared/constants/paths.ts:32`, exported `:56`), route
  `LearnRoutes.tsx:54`; page-inventory entry `/learn/goal-router` (`archetype: "wizard"`,
  `mode: "focus"`, `measure: "wizard"`, `gutter: "default"`, `header: "PageHeader"`,
  `status: "conforms"`); `.github/page-inventory.json` now has 21 entries (19 conforms, 2 existing
  diverges) with 2 wizard entries (`/learn/foundations`, `/learn/goal-router`).
- **Optional surface — learning preferences on `/settings`** (deferred — Q7 approved 2026-12-15): a
  separate settings surface for `HSK_SYLLABUS` / `weeklyStudyHours` is deferred; if one is ever added
  it belongs on the existing `/settings` route (`settings` archetype, browse mode, measure `settings`
  1000px), not a second wizard. Approved: defer; the router is the single v1 surface and re-running it
  changes the goal.
- **No separate route for the preview step.** Preview and confirmation live as steps within the
  wizard; they share the route and the fixed shell.
- **Gate flow link:** when `/learn/tone-gate` exists (Story 29-6, M2), the router surface links to it
  (unpassed state) and the gate pass state can link to the router; the router itself is not guarded.

### 2. Questions and decision matrix

Three question steps + one preview/confirm step (`Step N of 4`). All choices are `RadioGroup` inside
`Box variant="dark"` step bodies; one primary CTA per step. **The matrix is APPROVED (Q1, 2026-12-15,
owner approved the recommended default); the table below is the approved matrix.**

| Step            | Field id             | Question                               | Options (values)                                                                                                                                                                                                                                | Notes                                                                                      |
| --------------- | -------------------- | -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| 1               | `objective`          | "What is your main goal?"              | `certification` — Certification or academic (HSK exams, formal study); `everyday` — Travel, family, or everyday speaking; `not_sure` — **Not sure — start with Standard HSK (changeable later)**                                                | `not_sure` is first-class; its label carries "changeable later".                           |
| 1 (conditional) | `syllabusPreference` | "Which HSK syllabus edition?"          | Only when `objective = certification`. Owner decision Q3 approved 2026-12-15 (option (a)): show/default `"2025"` (HSK 3.0) only; render the default as a non-interactive line (`Badge`/`Box`), **never** an unmodelled "HSK 2.0" option.        | Not rendered and not persisted (null) for `everyday` / `not_sure`.                         |
| 2               | `horizon`            | "When do you want to reach your goal?" | `within_3m` — Within 3 months; `3_to_6m` — 3–6 months; `6_to_12m` — 6–12 months; `open` — No fixed timeline                                                                                                                                     | Maps to `weeklyStudyHours` (§3); show the resulting target as helper text after selection. |
| 3               | `handwriting`        | "How do you feel about handwriting?"   | `avoid` — Prefer to avoid handwriting for now; `some` — Willing to handwrite the HSK subset; `want` — Want handwriting / writing practice                                                                                                       | The tolerance question; drives track selection for `everyday`.                             |
| 4               | preview + confirm    | "Preview both loops, then choose"      | Read-only preview of both loops (provider seam, §9); result summary (track, weekly hours, syllabus if certification, "changeable later" note); primary CTA "Start Standard HSK" / "Start Fast Casual" commits; ghost Back returns to questions. | Preview never commits.                                                                     |

**Decision matrix (single source of truth; deterministic over 3 × 4 × 3 = 36 paths; Q1 approved
2026-12-15):**

Rule precedence:

1. `objective = certification` → **`standard_hsk`** (all horizons and handwriting values). Syllabus
   preference surfaced (only `"2025"`, Q3 approved 2026-12-15).
2. `objective = not_sure` → **`standard_hsk`**; write the intent (`goalObjective = "not_sure"` —
   field name approved Q11, 2026-12-15); label as changeable later. No syllabus preference surfaced.
3. `objective = everyday`:
   - `handwriting = avoid` → **`fast_casual`**
   - `handwriting = want` → **`standard_hsk`**
   - `handwriting = some` → **`fast_casual`** if `horizon ∈ {within_3m, 3_to_6m}`, otherwise
     **`standard_hsk`**

Flattened table (all 36 cells):

| Objective     | Handwriting         | within_3m     | 3_to_6m       | 6_to_12m      | open          |
| ------------- | ------------------- | ------------- | ------------- | ------------- | ------------- |
| certification | avoid / some / want | standard_hsk  | standard_hsk  | standard_hsk  | standard_hsk  |
| not_sure      | avoid / some / want | standard_hsk* | standard_hsk* | standard_hsk* | standard_hsk* |
| everyday      | avoid               | fast_casual   | fast_casual   | fast_casual   | fast_casual   |
| everyday      | some                | fast_casual   | fast_casual   | standard_hsk  | standard_hsk  |
| everyday      | want                | standard_hsk  | standard_hsk  | standard_hsk  | standard_hsk  |

`*` with the intent persisted (`goalObjective = "not_sure"`). Totals: 30 `standard_hsk`, 6
`fast_casual`. The verification artifact (Story 30.8) records the full 36-row expansion, not only
this summary.

### 3. Timeline → `weeklyStudyHours` (owner-approved Q2, 2026-12-15)

| Horizon     | `weeklyStudyHours`                             |
| ----------- | ---------------------------------------------- |
| `within_3m` | 7                                              |
| `3_to_6m`   | 5                                              |
| `6_to_12m`  | 3                                              |
| `open`      | 2 (matches Epic 37's default, `epic-37.md:39`) |

Stored as a shared constant (in the same goal-router constants module), not in component code. The
router writes the mapped target; no in-router override in v1 (approved); Epic 37 may later allow
per-learner editing.

### 4. Flow relative to `/learn/tone-gate` and guest semantics

- **Product order:** gate (Epic 29) → goal router (Epic 30) → loops (Epics 35/38). The router _runs
  after the gate_ as sequencing, not authorization.
- **No guard on the router:** `RequireToneGateGuard` stays on track-specific study queues only (Epics
  35/38). `/learn/goal-router` remains reachable like browsing (guest included). BM-3's lock is narrow
  and must not be widened.
- **Wiring (Story 30.7 — moved to Epic 29, 2026-12-15; blocked on Story 29-6):** gate pass CTA →
  `/learn/goal-router` (when `track` is null); router result/commit CTA when gate unpassed →
  link/route to `/learn/tone-gate`; if `GET /v1/tone-gate/status` reports passed, go to the
  post-commit destination (dashboard/learn). No redirect loops; no automatic first-run redirect in
  M1 (login/register keep current behaviour).
- **Guest semantics (Q5 approved 2026-12-15, option (a) — session-local, sign-in handoff):**
  - Guests may complete the three questions and view the preview (read-only). They **cannot write a
    server learner record** (no `PhaseGate` row, no `LearnerTrackHistory`).
  - Guest commit is **session-local only** (e.g. `localStorage` key `pinyinpal.goalRouter.v1`,
    survives a session boundary on that device), labelled "Saved on this device — sign in to save your
    track". Use `GuestUpsell` or an inline sign-in prompt; do not invent a guest row.
  - On sign-in/register, if a local guest choice exists and the draft still matches it, offer to
    persist it through the router submit; the server is authoritative; the local value is cleared
    after any successful server write. Fix `887e2d7c` (2026-12-15): edited answers suppress the
    handoff and commit as a normal registered write; an authenticated return with a matching local
    choice lands directly on step 4; `GuestUpsell` forwards optional router `state` and the
    goal-router register CTA passes `{ from: "/learn/goal-router" }`.
  - AC4's "appears in the switch history" is asserted for registered learners; guest evidence is the
    session-local persistence test only.
  - Alternative (not chosen — Q5 approved 2026-12-15: option (a)): block guest commit at sign-in
    (`GuestUpsell`) before any local persistence.

### 5. Component composition (all 18 confirmed in `.github/component-registry.json`)

No component is invented; no spine `Stepper`; no local component registration. Registry count
measured 2026-12-15: 46 components (39 shared). **M1 implementation note (30.5):** the surface
renders 12 of the 18 approved components (`PageShell`, `PageStack`, `ProgressBar`, `PageHeader`,
`Box`, `RadioGroup`, `Badge`, `Button`, `TextLink`, `Icon`, `EmptyState`, `GuestUpsell`). The step-4
result summary and handoff card use `Box variant="card"` rather than `Card`: spine `Card` is a fixed
title/subtitle/supportingText tile with **no `children` slot** (`CardProps` in
`@coji831/spine-react`), so it cannot host the pinned summary lines plus the track `Badge` — see the
implementation notes section.

| Role                                                | Component                                 | Registry state set / note                                                                 |
| --------------------------------------------------- | ----------------------------------------- | ----------------------------------------------------------------------------------------- |
| Page measure/shell                                  | `PageShell`                               | `archetype="wizard"`; `default`, `variant-catalog`, `reading-surface`                     |
| Step heading, position text                         | `PageHeader`                              | single `h1`; `eyebrow` "Step N of 4"; `with-description`, `with-eyebrow`; CTA slot unused |
| Vertical rhythm                                     | `PageStack`                               | `default`, `variant-catalog`                                                              |
| Step position                                       | `ProgressBar`                             | step position (4 steps); `default`, `empty` (+ indeterminate)                             |
| Step body / result / inline error                   | `Box`                                     | `variant="dark"` step body; `pass`/`error`; `variant-catalog`                             |
| The three questions + conditional syllabus options  | `RadioGroup`                              | `default`, `disabled`; selected state native to radio group                               |
| Result summary / preview panels                     | `Card`                                    | `default`, `edge`                                                                         |
| Track / hours / "changeable later" labels           | `Badge` (and `Chip` if needed)            | `variant-catalog`; non-colour signal                                                      |
| Primary / secondary / tertiary actions              | `Button` (`primary`, `ghost`), `TextLink` | `variant-catalog`, `loading`, `disabled`; `default`, `disabled`                           |
| Icons                                               | `Icon`                                    | `default`, `decorative`, `with-title`                                                     |
| Loading / route                                     | `Spinner`, `LoadingScreen`                | `variant-catalog`, `loading`; `default`                                                   |
| Error                                               | `ErrorScreen`                             | `error` — submit/preview failure + retry; never advances on error                         |
| Preview unavailable / no content                    | `EmptyState`                              | `default`, `with-icon`, `with-action` — honest no-preview state only                      |
| Guest commit sign-in                                | `GuestUpsell`                             | `default`                                                                                 |
| Optional preview switcher (Standard \| Fast Casual) | `Tabs`                                    | `default`, `edge` — optional; two stacked `Card`s are also acceptable at 720px            |

Not used / not available: spine `Stepper` (not barrelled, not registered; rejected by Epic 29's design
gate for the sibling wizard), local `BlueprintStepper` (unregistered), any new loop-preview component
(belongs to Epics 35/38 or is composed from `Card`/`Box`/`Badge`/`Button`).

### 6. Sketch (archetype anatomy)

```
┌ top bar (recessed): step position ("Step N of 4") ─────────────┐
│ rail (collapsed icon rail)                                      │
│ PageShell(archetype="wizard") → PageStack                      │
│  ┌ stepper: PageHeader eyebrow "Step N of 4" (live region)     │
│  │           + ProgressBar (4 steps)                            │
│  │  step: Box variant="dark"                                    │
│  │   Step 1: Question 1 (RadioGroup: certification / everyday /│
│  │           not sure — start Standard HSK, changeable later)  │
│  │           └ conditional syllabus field (certification only) │
│  │   Step 2: Question 2 timeline (RadioGroup) + hours hint     │
│  │   Step 3: Question 3 handwriting (RadioGroup)              │
│  │   Step 4: Result summary Card (track · hours · syllabus?)   │
│  │           + "changeable later" note                         │
│  │           + Preview panel: Tabs/Cards for both loops         │
│  │             (read-only; provider seam; no write)            │
│  │           controls slot:                                    │
│  │   [Back ghost]          [Start Standard HSK / primary]      │
│  └──────────────────────────────────────────────────────────────┘
└─────────────────────────────────────────────────────────────────┘
```

### 7. States, a11y, Storybook rule

- **Surface states (RTL integration + a11y; no page/feature story):** `default`; `hover`;
  `focus-visible`; `active`; `selected` (RadioGroup choices); `disabled` (Next disabled until current
  step answered; commit disabled in flight); `submitting` (commit loading + double-submit guard +
  `Spinner`); `error` (commit failure / preview fetch failure + retry; no state advance); `empty` (no
  loop preview provider — honest "preview arrives with the loops"; never fake); `edge` (re-run with
  existing track, guest, 320px reflow, server validation rejection, `not_sure` copy).
- **A11y (WCAG 2.2 AA):** persistent visually hidden live region announces step change; focus moves
  to the new step heading; position stated in text ("Step N of 4"), not only `ProgressBar`;
  `RadioGroup` labels/legends; colour never the sole signal (track / "changeable later" / status use
  text + icon/variant); keyboard operable; touch targets sized; 320px reflow; one saturated primary
  fill per step.
- **Storybook rule:** shared-component stories only (registry closed state sets); no page/feature
  story; surface state matrix covered by RTL integration + a11y tests. This replaces "Storybook-first
  wizard" in the epic close criteria.
- **No client-side authority:** the shared matrix may drive immediate display/prefill, but commit is
  server-validated and the server response is authoritative; no client boolean grants a track.

### 8. Data and API contract

**Approved schema (v1: additive `PhaseGate` extension — Q4 approved 2026-12-15, option A1).**
Additive nullable migration on `PhaseGate` (the learner record):

| Column                            | Type      | Meaning / values                                                                                                             | Written when                                |
| --------------------------------- | --------- | ---------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| `track` (exists)                  | `String?` | `"fast_casual"` \| `"standard_hsk"` \| null = not chosen                                                                     | ONLY through `LearnerTrackService.setTrack` |
| `weeklyStudyHours`                | `Int?`    | mapped from `horizon` (7/5/3/2); null = not set                                                                              | router commit (same transaction)            |
| `syllabusPreference`              | `String?` | only `"2025"` (HSK 3.0) offered (Q3 approved 2026-12-15); null unless certification                                          | router commit                               |
| `goalObjective`                   | `String?` | `"certification"` \| `"everyday"` \| `"not_sure"` — captures the "not sure" intent (AC2; field name Q11 approved 2026-12-15) | router commit                               |
| `goalHorizon` (optional)          | `String?` | raw answer for re-run prefill / telemetry                                                                                    | router commit                               |
| `handwritingTolerance` (optional) | `String?` | raw answer for re-run prefill / telemetry                                                                                    | router commit                               |

Do not add `track` to `User` (identity is not pedagogy — Epic 27 decision) and do not revive
`LearnerProfile`. The alternative — a new `LearnerGoal` (1:1) table — was not chosen (Q4 approved
2026-12-15: option A1).

**Single-writer / atomicity:** keep `LearnerTrackRepository.setTrack` the only track writer. The
repository's `setTrack` is one `prisma.$transaction`
(`LearnerTrackRepository.ts:65`, transaction `:71`) that upserts `PhaseGate` and inserts `LearnerTrackHistory`; any
goal-profile payload must join that transaction to stay atomic. Approved additive change:
`LearnerTrackService.setTrack(userId, track, source, goalProfile?)` — when `goalProfile` is supplied
(source must be `goal_router`), the transaction upserts `PhaseGate` with track + goal fields and
inserts the history row. Existing callers and tests stay valid; a same-value set returns
`{ changed: false }` and appends no history row.

**Decision-matrix module and shared types (Q1/Q2/Q3 approved 2026-12-15):** one pure shared module (e.g.
`packages/shared-constants/src/goal-router.js` + `index.d.ts`, exported from `shared-constants`),
alongside `LEARNING_TRACKS`: option value constants (`GOAL_OBJECTIVES`, `GOAL_HORIZONS`,
`HANDWRITING_TOLERANCES`), the timeline → hours table (`GOAL_STUDY_HOURS`), `decideGoal(answers)`
returning `{ track, weeklyStudyHours, syllabusPreference, goalObjective }` (deterministic, no I/O), and
validation helpers. The backend imports the same module and **recomputes** on submit (never trusts a
client-provided track); the frontend may import it only for display/prefill. Add typed shared fields
(`LearningTrack = "fast_casual" | "standard_hsk"` and the new optional `PhaseGate` fields); keep
`isPhaseGate` backward-compatible.

**Phase-gate endpoint (verbatim from `ROUTE_PATTERNS`):** `GET /v1/progression/phase-gate` and
`PUT /v1/progression/phase-gate` — `progressionPhaseGate: "/v1/progression/phase-gate"`
(`packages/shared-constants/src/index.js:19`; `@Get("phase-gate")`
`progression-nest.controller.ts:147`, `@Put("phase-gate")` `:202`). The GET returns the full
`PhaseGate` row; `PUT` accepts only `{phase?, passed?, gateCriteria?}` and cannot set track.
**Landed in 30.2:** OpenAPI now documents a `PhaseGate` schema (including the five goal-router
fields) referenced by both GET (`openapi.yaml:835`) and PUT (`:868`) 200 responses.

**Implemented endpoint — verbatim from `ROUTE_PATTERNS` (30.3, 2026-12-15):**

| Endpoint                         | Auth                            | Request / response                                                                                                                                                                        | Behaviour                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| -------------------------------- | ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `POST /v1/goal-router/decisions` | `RequireAuthGuard` (registered) | Body: `{ objective, horizon, handwriting, syllabusPreference? }`; response: `{ track, previousTrack, changed, weeklyStudyHours, syllabusPreference, goalObjective, historyEntryCreated }` | Validates answers against the shared constants; enforces `syllabusPreference` only when `objective = certification` (reject otherwise; default `"2025"` when omitted for certification); recomputes `decideGoal`; calls `LearnerTrackService.setTrack(userId, track, TRACK_SOURCES.GOAL_ROUTER, goalProfile)`; returns the resolved decision. Same track → `changed: false`, no history row; goal fields still upsert. 400 `VALIDATION_ERROR`; 500 `UPDATE_FAILED`; guests 401 `AUTH_REQUIRED` / 403 `INVALID_TOKEN`. `ROUTE_PATTERNS.goalRouterDecisions` (`index.js:38`); OpenAPI `openapi.yaml:3148`. |

**Proposed endpoint — NOT in `ROUTE_PATTERNS`, NOT implemented (Story 30.6, moved to Epics 35/38, 2026-12-15):**

| Proposed                                                                         | Auth                                      | Request / response                                                                | Behaviour                                                                                                                      |
| -------------------------------------------------------------------------------- | ----------------------------------------- | --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `GET /v1/goal-router/preview` (moved to Epics 35/38 with Story 30.6, 2026-12-15) | `OptionalAuthGuard` or public (read-only) | Response: `{ standardHsk: LoopPreview \| null, fastCasual: LoopPreview \| null }` | Read-only; no writes, no `setTrack`; delegates to Epics 35/38 preview providers; returns null for providers not yet available. |

- **Guests:** no server write endpoint for guests; guest commit is frontend local storage only (§4).
  The preview endpoint may be public; the decision endpoint requires auth.
- **"Not sure" intent:** `goalObjective = "not_sure"` on `PhaseGate` (Q11 approved 2026-12-15)
  satisfies AC2. No separate
  GET history endpoint is needed for Epic 30; AC4 is verified by the DB integration test
  (`LearnerTrackHistory` row with `source = "goal_router"`, `previousTrack = null`).
- **Validation errors:** reject unknown objective/horizon/handwriting/syllabus values, reject
  syllabus on non-certification, reject invalid hours (server owns the mapping), return a structured
  validation error.

### 9. Preview-both-loops contract (Q9 approved 2026-12-15 — option B1)

**What can be honestly previewed today:** nothing that is a real loop sample. Epics 35/38 (the
composers) and their preview seam do not exist; Epic 28 provides no preview; the only bands (Standard
40–50 / 40–45 / 10–15; Fast Casual 80 / 20 / 0) live in Epic 35/38 text, not in executable code. **Do
not synthesize a fake session in Epic 30.**

**Loop-owned preview provider seam (approved — B1):**

```
LoopPreview {
  track: "standard_hsk" | "fast_casual"
  title: string
  summary: string              // one sentence, honest
  composition: { audioSpeaking: [number, number], reading: [number, number], writing: [number, number] }
  sampleItems: Array<{ id, kind: "word" | "chunk" | "phrase", text, pinyin?, gloss?, audioRef? }>
}
Provider: Epic 35 (standard_hsk) and Epic 38 (fast_casual) each expose a read-only preview provider
Epic 30 endpoint (proposed): GET /v1/goal-router/preview -> { standardHsk: LoopPreview | null, fastCasual: LoopPreview | null }
```

- Epics 35/38 own composition truth and sample selection; Epic 30 only fetches and renders (read-only
  `Card`/`Tabs`/`Badge` composite; no new component).
- **Honest interim state (M1):** when a provider returns null, the preview step shows an `EmptyState`
  ("Preview of both loops arrives with the loops") with a continue/back action, or the preview step is
  hidden until providers exist. Never render a fabricated sample.
- **"Preview does not commit" (AC3) structured as:**
  1. **Separate read-only step:** preview uses `GET` only; no `POST /v1/goal-router/decisions`, no
     `setTrack` call, no local commit; returning/back or leaving the wizard leaves `track` null (for a
     new learner) and history empty.
  2. **Explicit commit boundary:** only the confirm-step primary CTA calls the decision endpoint; the
     server recomputes the matrix and writes once.
  3. **Tests / verification artifact:** (a) integration test calls preview then asserts
     `PhaseGate.track` unchanged / no history row; (b) RTL test exercises all preview/back paths and
     asserts no decision POST and no storage write; (c) commit test asserts exactly one POST and one
     `goal_router` history row; (d) preview endpoint has no mutating Prisma call (code scan / spy).
- **M2 dependency:** real preview sample content is blocked on Epics 35/38 exposing the provider seam
  — **moved to Epics 35/38 with Story 30.6 (recorded 2026-12-15)**; M1 renders the honest `EmptyState`.
  Q9 approved 2026-12-15 (option B1): never ship a fabricated preview sample. A band-only "pacing
  summary" (B3) was not chosen; if ever wanted it must be labelled as a summary, not AC3's real sample,
  and its bands must come from the shared 35/38 constants.

### 10. Ownership boundaries and cross-epic notes

- **Epic 29** owns the gate surface at `/learn/tone-gate` (owner-approved 2026-12-14); **Epic 30**
  owns the goal router and links to the gate; **Epic 31** owns the recording/pitch-overlay UI for the
  gate; **Epics 35/38** own the loops and therefore the preview providers and composition truth;
  **Epic 37** consumes `weeklyStudyHours`; **Epic 41** owns the path-switch bridge (unidirectional
  in v1).
- **Cross-reference gap (premise correction 11, resolved 2026-12-15):** `docs/planning/epics/epic-35.md`,
  `epic-38.md`, `epic-40.md` and `epic-41.md` consume `track` / `weeklyStudyHours` but their dependency
  lines did not list Epic 30 (only `epic-37.md:47` does); `## Incoming from Epic 30 (recorded
2026-12-15)` cross-reference sections were recorded in all four receiving epics (dependency lines left
  unchanged).
- **Epic 27 receiver obligations:** goal router → Epic 30; a settings surface for the `HSK_SYLLABUS`
  flag, if one lands → Epic 30 (`docs/business-requirements/epic-27-lexical-mastery-spine/README.md:430,433`).
  Q7 approved 2026-12-15: defer the settings card and re-run the router instead.
- **Story 27-3 BR rule 4:** "whether returning to `fast_casual` is offered is a product decision for
  epic 30" — recorded as Q6 and approved 2026-12-15: the router re-run is allowed either way at record
  level; Fast Casual → Standard routes through Epic 41's bridge when available; the reverse bridge
  remains post-v1 EXP-02.

### 11. Owner-approved product decisions (APPROVED 2026-12-15 — owner approved the recommended default)

Recorded 2026-12-15 from the architect brief §8 (12 items). **All 12 are APPROVED (2026-12-15, owner
verbatim: "approve with the recommendation")**; each item's approved decision is the architect's
recommended default, and no open owner-decision marker remains.

1. **Decision matrix — APPROVED (2026-12-15, owner approved the recommended default)**
   - Proposed: `certification → standard_hsk`; `not_sure → standard_hsk` + intent `not_sure`;
     `everyday → fast_casual` when `handwriting = avoid`, or `handwriting = some` with horizon within
     6 months, else `standard_hsk` (full 36-cell table in §2).
   - Approved decision (recommended default): approve as proposed (deterministic, explainable,
     Standard is default when unsure). Feeds Stories 30.1, 30.3, 30.5.

2. **Timeline → `weeklyStudyHours` values — APPROVED (2026-12-15, owner approved the recommended default)**
   - Proposed: `within_3m` = 7, `3_to_6m` = 5, `6_to_12m` = 3, `open` = 2 (Epic 37 default 2 h).
   - Approved decision (recommended default): approve; integer hours; no in-router override in v1
     (editable later by Epic 37 / settings). Feeds Stories 30.1, 30.2.

3. **Syllabus preference options — APPROVED (2026-12-15, owner approved the recommended default)**
   - (a) Offer only the modelled HSK 3.0 / `"2025"` default now, second edition hidden until
     modelled; (b) relabel the second option honestly as `"2021-draft"`; (c) add an HSK 2.0
     constant/data model (new counts, validator, consumer work — larger scope).
   - Approved decision (recommended default): (a) — show/default `"2025"` (HSK 3.0) only; never
     present an unmodelled "HSK 2.0" choice.

4. **Storage model for goal state — APPROVED (2026-12-15, owner approved the recommended default)**
   - (a) Add nullable columns to `PhaseGate` (recommended; reuses `GET /v1/progression/phase-gate` +
     `usePhaseGate`); (b) new `LearnerGoal` table; (c) hybrid. Also: persist raw answers
     (`goalHorizon`, `handwritingTolerance`) for re-run prefill / telemetry?
   - Approved decision (recommended default): option A1 — (a) with the three required fields
     (`weeklyStudyHours`, `syllabusPreference`, `goalObjective`) + raw answers optional; `track`
     written only through `LearnerTrackService.setTrack(..., TRACK_SOURCES.GOAL_ROUTER)`. Feeds
     Story 30.2.

5. **Guest semantics — APPROVED (2026-12-15, owner approved the recommended default)**
   - (a) Guests complete wizard + preview; no server write; choice stored session-locally until
     sign-in, then persisted through the router (recommended); (b) require sign-in before committing
     (`GuestUpsell` gate).
   - Approved decision (recommended default): option (a) — session-local, sign-in handoff. AC4's
     session-boundary + history evidence is asserted for registered learners; guest evidence is
     local-only. Feeds Story 30.4.

6. **Router re-run direction vs Epic 41's unidirectional bridge — APPROVED (2026-12-15, owner approved the recommended default)**
   - (a) Re-run allowed either way at the record level (Epic 27 accepts any change; "changeable
     later" keeps its meaning); when 41 exists, Fast Casual → Standard should route through 41's
     bridge for carryover, not the bare router; reverse bridge remains post-v1 EXP-02
     (recommended); (b) restrict re-run to Fast Casual → Standard only (then "not sure — start
     Standard, changeable later" cannot later move to Fast Casual); (c) no re-run until 41.
   - Approved decision (recommended default): option (a) — router re-run allowed either way at record
     level; Fast Casual → Standard routes through Epic 41's bridge when available; reverse bridge
     remains post-v1 EXP-02; with explicit copy; recorded in `epic-30.md` and cross-referenced to
     `epic-41.md`.

7. **Router route and settings surface — APPROVED (2026-12-15, owner approved the recommended default)**
   - Route: `/learn/goal-router` (recommended, sibling of `/learn/tone-gate`) vs `/onboarding/...` or
     `/learn/goal`. Settings: defer a separate `/settings` card (recommended; re-run the router for
     now) vs add a `settings`-archetype card for syllabus / weekly hours now.
   - Approved decision (recommended default): route `/learn/goal-router`; defer the separate settings
     card. Feeds Stories 30.5, 30.2.

8. **Milestone slicing / proceed decision — APPROVED (2026-12-15, owner approved the recommended default)**
   - (a) Approve M1 now (engine + storage + API + wizard without fake preview) and M2 blocked (real
     preview, post-gate wiring, verification); (b) hold the whole epic until Epics 35/38 and Story
     29-6 are ready.
   - Approved decision (recommended default): option (a) — approve M1 now (30-1…30-5), M2 blocked
     (30-6…30-8). M1 supplies `track` + `weeklyStudyHours` for Epics 35/37/38; AC3 and epic close
     wait for M2.

9. **Preview approach — APPROVED (2026-12-15, owner approved the recommended default)**
   - (a) Loop-owned preview provider seam, real sample in M2 (recommended); (b) static pacing summary
     in Epic 30 now (not AC3); (c) wait for the full loops.
   - Approved decision (recommended default): option (a) — B1 loop-owned preview provider seam, real
     sample in M2; never ship a fabricated preview sample. Feeds Story 30.6.

10. **Router ↔ tone-gate ordering and guard — APPROVED (2026-12-15, owner approved the recommended default)**
    - (a) UX sequencing only; no guard on the router; the guard stays on Epics 35/38 study queues
      (recommended); (b) guard/redirect the router on `toneGatePassed` (adds coupling to the blocked
      34 → 31 → Q11 chain and widens BM-3's lock).
    - Approved decision (recommended default): option (a) — C1 UX sequencing only; no router guard;
      the guard stays on Epics 35/38 study queues. Feeds Story 30.7.

11. **"Not sure" intent storage shape — APPROVED (2026-12-15, owner approved the recommended default)**
    - Store `goalObjective = "not_sure"` on the learner record (recommended; satisfies "writes that
      intent to the record" and carries telemetry value) vs a dedicated boolean / separate flag column
      vs history-only metadata.
    - Approved decision (recommended default): field name `goalObjective` (with raw `goalHorizon` /
      `handwritingTolerance` optional); server rejects unknown values.

12. **Residual "studied-item" note (Q3/G3) from `epics-25-49.md:308` — APPROVED (2026-12-15, owner approved the recommended default)**
    - Confirm it does not block Epic 30 and carry it as a one-line BR-time item (recommended), or
      resolve it now.
    - Approved decision (recommended default): carry as a one-line BR-time note; no Epic 30 story is
      blocked (feature-validation records G3 as needed before Epic 42, not 30 —
      `docs/business/research/feature-validation-2026.md:89,156`).

### 12. Residual studied-item note (recorded 2026-12-15)

`docs/planning/epics-25-49.md:308` carries a non-blocking residual note: the "studied-item"
definition (Q3/G3) was flagged as a pre-epic-30 need in feature-validation. It does not appear in the
10-item list, and feature-validation records G3 as needed before Epic 42 (`feature-validation-2026.md:89,156`).
Owner decision Q12 approved 2026-12-15: it is **not** an Epic 30 blocker; it is carried here and in
the BR README as a one-line BR-time note; no Epic 30 story is blocked; the definition is a 42-facing
decision.

---

## Phase 2 design gate — component set and states

Owner-approved 2026-12-15 (User Preview Gate; uiux-designer deliverable — delivered inline, not
persisted, Epic 29 precedent). No production code, logic, API wiring, or CSS was written by the
design gate; the design record lands here.

### Archetype confirmation

`wizard` — [`docs/guides/design/page-archetypes.md`](../../guides/design/page-archetypes.md) §13:
mode `focus`, measure `wizard` (720px), chrome rail collapsed / top-bar recessed, fixed shell, one
step visible at a time, inner scroll. `provenance: none` (in-repo exemplars only —
`FoundationsPage` at `/learn/foundations`, Epic 29's gate wizard design spec). Composition-law tier:
task session (wizard) → detail tier throughout; the step-4 preview panel is a read-only teaser inside
the detail-tier wizard, not a peek surface.

Page-inventory target (landed 30.5): route `/learn/goal-router`, archetype `wizard`, mode `focus`,
chrome `{ rail: "collapsed", topbar: "recessed" }`, anatomy `{ shell: "PageShell", measure: "wizard",
gutter: "default", header: "PageHeader" }`, status `conforms`; page component `GoalRouterPage`;
`ROUTE_ARCHETYPES` carries the exact wizard entry as `/learn/foundations`.
`provenance: none` — no External Borrowing Protocol entry.

### Component set and state lists (18 registry components — story contract)

| Component       | Tier   | States on this surface · registry story states                                                                                                                                                                                                                                                                                                                                          |
| --------------- | ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PageShell`     | detail | frame owns 720px measure/pad (`archetype="wizard"`) on every step · `default`, `variant-catalog`, `reading-surface`                                                                                                                                                                                                                                                                     |
| `PageHeader`    | detail | single `h1`; `eyebrow="Step N of 4"`; `description`; CTA slot unused · `default`, `with-description`, `with-cta`, `with-eyebrow`                                                                                                                                                                                                                                                        |
| `PageStack`     | detail | vertical section rhythm (`size="default"`) · `default`, `variant-catalog`                                                                                                                                                                                                                                                                                                               |
| `ProgressBar`   | detail | 4-step position `value={(step/4)*100}` (25/50/75/100), `label="Goal router progress"` · `default`, `empty` (+ indeterminate)                                                                                                                                                                                                                                                            |
| `Box`           | detail | step body `variant="dark"`; inline error `variant="error"`; confirmation `variant="pass"`; summary/handoff `variant="card"` · `variant-catalog`                                                                                                                                                                                                                                         |
| `RadioGroup`    | detail | steps 1–3 questions, `layout="vertical"`; native selected; defensive `disabled`/`error` inline; `label` is the question legend · `default`, `disabled`                                                                                                                                                                                                                                  |
| `Card`          | detail | planned for summary/preview panels; **not rendered in M1** — spine `Card` has no children slot, summary/handoff use `Box variant="card"` · `default`, `edge`                                                                                                                                                                                                                            |
| `Badge`         | detail | track label (`Standard HSK` / `Fast Casual`); non-colour signal · `variant-catalog`                                                                                                                                                                                                                                                                                                     |
| `Chip`          | detail | optional non-interactive metadata labels only; no interactive Chip on this surface; not rendered in M1 · `variant-catalog`                                                                                                                                                                                                                                                              |
| `Button`        | detail | `primary` (Continue, commit CTA `Start Standard HSK` / `Start Fast Casual`, `Try again`, `Save my choice`), `ghost` (Back); loading + disabled in flight · `variant-catalog`, `loading`, `disabled`                                                                                                                                                                                     |
| `TextLink`      | detail | `Back to dashboard` (registered success); `Sign in` (guest saved → login with `state: { from: learn_goal_router }`) · `default`, `disabled`                                                                                                                                                                                                                                             |
| `Icon`          | detail | decorative `book` (empty preview), `check` (confirmation), `save` (guest upsell) · `default`, `decorative`, `with-title`                                                                                                                                                                                                                                                                |
| `Spinner`       | detail | inline loading in spinner/loading states; not rendered in M1 · `variant-catalog`, `loading`                                                                                                                                                                                                                                                                                             |
| `LoadingScreen` | detail | preview-panel provider-pending block only (`message="Loading loop previews…"`); never gates step 1; not rendered in M1 · `default`                                                                                                                                                                                                                                                      |
| `ErrorScreen`   | detail | reserved route-level fallback only; step-4 commit/preview errors use inline `Box variant="error"`; not rendered in M1 · `error`                                                                                                                                                                                                                                                         |
| `EmptyState`    | detail | honest preview-unavailable state; `with-icon` (`Icon name="book"`); no action inside (controls row owns Back/commit) · `default`, `with-icon`, `with-action`                                                                                                                                                                                                                            |
| `GuestUpsell`   | detail | guest saved state only; title `Save your track`, description `Your track is saved on this device. Sign in to keep it across devices.`, `icon="save"`, `ctaLabel="Create an account to save your track"`, `to={register_page}`; fix `887e2d7c` forwards optional router `state` (registry description updated); goal-router CTA passes `state={{ from: learn_goal_router }}` · `default` |
| `Tabs`          | detail | optional preview switcher (`Standard HSK` \| `Fast Casual`) when both previews exist in M2; not rendered in M1 (both null) · `default`, `edge`                                                                                                                                                                                                                                          |

**Not used:** spine `Stepper` (not barrelled/registered), local `BlueprintStepper`, any new
preview/loop component, any new token or measure.

### Surface state matrix (integration/a11y verified — no story)

| Surface state              | Where it lives                                                                                                                                                                                                                                                                                                                                                                                                            | Verification                 |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------- |
| `default`                  | step rendered, nothing submitted; Continue disabled until answered; no Back on step 1                                                                                                                                                                                                                                                                                                                                     | RTL integration + a11y       |
| `hover` / `focus-visible`  | shared component states only; focus ring ≥2px / 3:1; step change moves focus to the feature focus anchor                                                                                                                                                                                                                                                                                                                  | component story + RTL        |
| `active`                   | Button pressed                                                                                                                                                                                                                                                                                                                                                                                                            | component story              |
| `selected`                 | native radio checked; syllabus line appears only for `certification`; timeline helper linked via `aria-describedby`                                                                                                                                                                                                                                                                                                       | RTL integration              |
| `disabled`                 | Continue disabled until current step answered; Back stays keyboard-reachable; commit disabled while in flight                                                                                                                                                                                                                                                                                                             | RTL integration              |
| `submitting`               | primary `Button loading` + disabled; `submittingRef` double-submit guard; exactly one POST for registered / one local write for guest                                                                                                                                                                                                                                                                                     | RTL integration              |
| `error`                    | inline `Box variant="error"` (`role="alert"`) `Failed to save your track` + `Try again`; preview error copy; stay on step 4, never advance, no local write on error                                                                                                                                                                                                                                                       | RTL integration + a11y       |
| `empty`                    | both provider results `null` → `EmptyState` (`Preview of both loops arrives with the loops` / `The real sample appears when the study loops are built — nothing here is a placeholder.`) with decorative `Icon name="book"`; no fabricated sample; no network; no write                                                                                                                                                   | RTL integration              |
| `committed / result`       | registered success replaces the CTA with confirmation `Box variant="pass"` (server fields, `changed:false` → `No change — you're still on {label}.`, `Back to dashboard`, focus moves to the container); guest saved → `Saved on this device — sign in to save your track` + `GuestUpsell` (state `{ from: learn_goal_router }`) + `Sign in`; any successful server write clears the local key and shows the confirmation | RTL integration + a11y       |
| `guest / handoff`          | steps 1–4 usable as guest; commit local-only; sign-in returns with a matching local choice → lands directly on step 4 with handoff `Box variant="card"` + `Save my choice`; edited answers suppress handoff and commit as a normal registered write; failure keeps the local key + retry                                                                                                                                  | RTL integration + hook tests |
| `blocked / post-gate link` | none in M1: no `/learn/tone-gate` link (route absent), no `RequireToneGateGuard`, no redirect on `toneGatePassed`, no auto first-run redirect; router reachable by guest and registered                                                                                                                                                                                                                                   | route test + RTL             |
| `edge`                     | re-run with existing track shows `Current track: {label}.`; `changed:false` no-change copy; not_sure copy; certification syllabus line toggles; 320px reflow; labels wrap                                                                                                                                                                                                                                                 | RTL + design-audit baseline  |

### Pinned copy (as built)

- Step 1 — `Your main goal` / `Choose what you're working toward — changeable later.`; `RadioGroup`
  `What is your main goal?`: `certification` — `Certification or academic — HSK exams, formal study`;
  `everyday` — `Travel, family, or everyday speaking`; `not_sure` — `Not sure — start with Standard
HSK, changeable later`; conditional line `Syllabus: HSK 3.0 (2025)` (certification only; never
  `HSK 2.0`).
- Step 2 — `Your timeline` / `Your timeline sets a weekly study target.`; `When do you want to reach
your goal?`: `Within 3 months`, `3–6 months`, `6–12 months`, `No fixed timeline`; helper
  `About {7|5|3|2} hours of study a week.` (`aria-describedby`).
- Step 3 — `Handwriting` / `Tell us how much handwriting fits your goal.`; `How do you feel about
handwriting?`: `avoid` — `Prefer to avoid handwriting for now`; `some` — `Willing to handwrite the
HSK subset`; `want` — `Want handwriting / writing practice`.
- Step 4 — `Preview both loops, then choose` / `Review your choice, then confirm — nothing is saved
until you confirm.`; summary lines (`Badge` track, `Weekly study target: {n} hours.`, `Syllabus:
HSK 3.0 (2025).` iff certification, `You chose not sure, so we started you on Standard HSK —
changeable later.` iff not_sure, `Current track: {label}.` on re-run, `Changeable later — re-run
this router any time.`); `EmptyState` title/description above; commit CTA `Start Standard HSK` /
  `Start Fast Casual`; success `Back to dashboard`; guest `Saved on this device — sign in to save
your track`; handoff `You chose {track} on this device. Save it to your account?` + `Save my
choice`; error `Failed to save your track` + `Try again`; live region `Step {n} of 4: {title}`.

### Keyboard, focus and a11y rules

Persistent visually hidden live region (`role="status" aria-live="polite" aria-atomic="true"`,
`Step {n} of 4: {title}`); focus moves to a feature-owned visually hidden focus anchor
(`<span tabIndex={-1} ref>`) on step change only, never on mount; `PageHeader` keeps no ref API;
focus moves to the confirmation/guest-saved container when the CTA unmounts; native radios with
arrow keys; logical tab order; no focus traps; Escape unused; colour never the sole signal; targets
follow `--size-touch` and primary clears 44px; 320px reflow; reduced-motion is global-token only;
no feature-local custom-drawn indicators; `pages.a11y.test.tsx` auto-includes `/learn/goal-router`
from the page inventory (guest state, axe WCAG tags).

### Brief defects resolved (designer decision, owner-confirmed 2026-12-15)

1. **`Stepper` not briefable** → `ProgressBar` + step-position text (`PageHeader` eyebrow "Step N of
   4" + live region). No spine `Stepper` adoption/re-export, no local registration.
2. **"Storybook-first" contradicts repo rules** (page/feature stories retired; `ALLOWED_STATES` lacks
   surface states) → shared-component stories only; the surface gets no page/feature story; surface
   states via RTL integration + a11y; no registry state additions.
3. **Copy reconciliation** — the `not_sure` label uses the architect-brief string `Not sure — start
with Standard HSK, changeable later`; step-4 recoverable errors use inline `Box variant="error"`
   (preserving context and the single-primary rule), with `ErrorScreen` reserved for a route-level
   fallback.

### Resolution confirmations

| Item                                | Resolution                                                                                                                                                                   |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ProgressBar` + text over `Stepper` | Confirmed — wizard archetype §13 composition; step position stated in text; no spine `Stepper` adoption/re-export/registration                                               |
| Focus mode                          | Confirmed — rail collapsed, top-bar recessed, fixed shell, inner scroll, one step visible; `pageChrome.ts` `ROUTE_ARCHETYPES` carries the exact wizard entry                 |
| Wizard measure 720px                | Confirmed — `PageShell archetype="wizard"` owns `--page-measure-wizard`; no page max-width/centring wrapper                                                                  |
| `provenance: none`                  | Confirmed — no External Borrowing Protocol entry; in-repo exemplars only                                                                                                     |
| No fake preview                     | Confirmed — M1 provider seam returns `{ standardHsk: null, fastCasual: null }`; honest `EmptyState`; no network call, no write                                               |
| No router guard                     | Confirmed — no `RequireToneGateGuard`, no redirect on `toneGatePassed`, reachable by guest and registered; the post-gate link (Story 30.7) was moved to Epic 29 (2026-12-15) |

**Open design questions:** none.

### Owner approval (2026-12-15)

The owner approved the Story 30-5 design-gate deliverable (User Preview Gate) on **2026-12-15**: the
18-component set (12 rendered in M1), pinned copy, state matrix, a11y rules, per-step wireframes and
the resolution confirmations above — with shared-component stories only, no new component, no spine
change, `provenance: none`, no fake preview, and no router guard. The post-implementation browser
capture of the running app at `/learn/goal-router` was to be recorded in the Story 30.8 verification
artifact — **not captured** (recorded honestly as a known limitation in Story 30.8, 2026-12-15).

---

## Implementation notes — M1 landed (2026-12-15)

- **Decision matrix:** `packages/shared-constants/src/goal-router.js` + barrel/typings exports;
  `validateGoalAnswers` + `decideGoal`; 36-row table test (30 `standard_hsk`, 6 `fast_casual`);
  shared-constants suite 5 files / 42 tests passed. Shared types in `packages/shared-types/src/index.ts`
  (`LearningTrack`, `GoalObjective`, `GoalHorizon`, `HandwritingTolerance`, `GoalAnswers`,
  `GoalDecision`, `GoalDecisionResponse`, optional `PhaseGate` fields); fix `2174e7f5` adds
  `GoalSyllabusPreference = "2025"` and closed union types on `GoalProfile` / shared fields.
- **Storage field list:** five nullable `PhaseGate` columns landed in
  `apps/backend/prisma/schema.prisma:282-286` — `weeklyStudyHours Int?`, `syllabusPreference String?`,
  `goalObjective String?`, `goalHorizon String?`, `handwritingTolerance String?` — via hand-written
  migration `20261215120000_add_goal_router_fields` (additive SQL, commented reversal). **Applied and
  verified on the Neon dev branch 2026-12-15** (`npm run db:migrate:deploy
--workspace=@mandarin/backend` exit 0; `prisma migrate status` reports the schema up to date;
  `_prisma_migrations` `finished=true`, `rolled_back=false`; `information_schema` shows all five
  columns nullable and the 6 existing `PhaseGate` rows null on the new fields). OpenAPI `PhaseGate`
  schema + GET/PUT refs (`openapi.yaml:820,835,868`).
- **API:** `POST /v1/goal-router/decisions` (`ROUTE_PATTERNS.goalRouterDecisions = "/v1/goal-router/decisions"`,
  `RequireAuthGuard`, 200; 400 `VALIDATION_ERROR`; 500 `UPDATE_FAILED`; 401/403 from the guard);
  response fields `{ track, previousTrack, changed, weeklyStudyHours, syllabusPreference,
goalObjective, historyEntryCreated }`; `LearnerTrackService.setTrack(userId, track,
TRACK_SOURCES.GOAL_ROUTER, goalProfile)` in one `prisma.$transaction`; `goalProfile` requires
  source `'goal_router'`; same-track re-run upserts goal fields and appends no history row.
- **Frontend surface:** `/learn/goal-router` (`learn_goal_router`, `LearnRoutes` → `GoalRouterPage` →
  `GoalRouterWizard`); 4 steps; `ProgressBar` + `Step N of 4` eyebrow + live region; 12 of the 18
  approved components rendered; `useGoalRouter` state/commit orchestration; `useLoopPreviews` M1
  seam returns `{ isLoading: false, error: false, standardHsk: null, fastCasual: null, retry: noop }`
  (no preview endpoint exists — `GET /v1/goal-router/preview` remains proposed/M2); no router guard;
  no `/learn/tone-gate` link; page-inventory `/learn/goal-router` conforms (21 entries, 19 conforms,
  2 existing diverges).
- **Design-gate implementation change:** the step-4 result summary and the handoff card use
  `Box variant="card"` instead of `Card`, because spine `Card` has no `children` slot (`CardProps`
  exposes `title`, `subtitle`, `supportingText`, `icon`, `badge`, `isLocked`, destination — no
  children). `Box` is in the approved 18-component pool; no new component/spine change/registry
  addition. `Card`, `Chip`, `Spinner`, `LoadingScreen`, `ErrorScreen`, `Tabs` are not rendered in M1.
- **Guest semantics:** `localStorage` key `pinyinpal.goalRouter.v1` (`readGuestGoalChoice`,
  `saveGuestGoalChoice`, `clearGuestGoalChoice`); guest commit writes the local key only; handoff
  `persistGuestGoalChoice` clears the key only after a successful POST (kept on failure); fix
  `887e2d7c` gates the handoff on the draft matching the device-local choice, clears the key after
  any successful server write (including a normal registered commit), opens step 4 on authenticated
  return with a matching local choice, forwards router `state` through `GuestUpsell`, adds
  `normalizeSyllabusPreference`, and trims the feature barrel (`ea3c6f03`); registered prefill/read
  via the existing `GET /v1/progression/phase-gate` / `usePhaseGate` (single fetch).
- **Verification (engineer-reported after the 2026-12-15 fix pass):** shared constants 5 files / 42
  tests passed; shared-types tsc passed; backend typecheck/lint passed; backend full unit 84 files /
  861 tests passed; frontend targeted 8 files / 53 tests passed; frontend full suite 169 files /
  1274 tests passed; frontend build passed; eslint on touched files reported 0; `format:check`
  passed; `design:lint` passed (0 findings); `design-audit:foundation` PASS; `design-audit` full run
  271 errors / 394 warnings / 665 findings identical to the pre-existing baseline (no goal-router
  findings; pre-existing `GuestUpsell` heading warning line 45); `check:page-inventory` PASS (21
  entries, 19 conforms, 2 existing diverges); `check:module-boundaries` PASS;
  `check:registry-stories` PASS (39 shared components). **DB verification completed 2026-12-15 on
  the Neon dev branch:** migration applied (`prisma migrate deploy` exit 0; status "Database schema
  is up to date!"); `apps/backend/tests/integration/goal-router.test.ts` 1 file / 4 tests passed;
  `tests/integration/learner-track.test.ts` 1 file / 1 test passed;
  `tests/integration/nest/quiz-progression-parity.test.ts -t "progression"` 1 file / 41 tests passed
  (`RUN_DB_WRITE_TESTS=1`); app-level read after a goal-router commit returned `track=standard_hsk`,
  `weeklyStudyHours=5`, `syllabusPreference="2025"`, `goalObjective="certification"`,
  `goalHorizon="3_to_6m"`, `handwritingTolerance="some"`, history rows 1; cleanup audit 0 synthetic
  rows, 6 total `PhaseGate` rows, 0 non-null goal fields. **Skipped honestly:** `test-storybook` not
  run (shared component `GuestUpsell` changed in `887e2d7c` — optional `state` prop + registry
  description — while no shared story file changed); design-gate post-implementation browser capture
  of `/learn/goal-router` was pending for Story 30.8 — **not captured** (Story 30.8 record, 2026-12-15).
  `apps/frontend/src/features/goal-router/docs/design.md` does not exist.
