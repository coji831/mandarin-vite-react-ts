---
purpose: "Implementation spec + verification-artifact record for story 30.8 — the Epic 30 verification artifact: full 36-row decision matrix, M1 preview-does-not-commit, session/history, not-sure intent, guest semantics and a11y evidence; completed 2026-12-15 for the M1 scope after the owner scope transfer (30-6 → Epics 35/38, 30-7 → Epic 29)"
status: completed
last-verified: 2026-12-15
type: story
---

# Implementation 30-8: Epic 30 Verification Artifact

> **BR Reference:** [`docs/business-requirements/epic-30-goal-based-router/story-30-8-epic-30-verification-artifact.md`](../../business-requirements/epic-30-goal-based-router/story-30-8-epic-30-verification-artifact.md)
> **Last Updated:** December 15, 2026
> **Status:** completed — 2026-12-15, for the M1-delivered evidence after the owner-directed scope
> transfer (Story 30.6 → Epics 35/38; Story 30.7 → Epic 29). The surviving verification-artifact
> record is this document (Epic 26 Story 26.8 precedent — `verification-artifacts/` is gitignored).

> **Full local artifact (gitignored):** `verification-artifacts/epic-30-goal-based-router.md` —
> local copy of this record; `verification-artifacts/` is gitignored by design
> (`verification-artifacts/README.md`), so **this document is the record that survives on `main`**.

## Technical Scope

One structured verification artifact in `verification-artifacts/` following the repo's naming
convention `<type>-<epic>-<story>.<ext>`, recording measured evidence for Epic 30 AC1–AC4: the full
36-row decision matrix, preview-does-not-commit, session-boundary + `LearnerTrackHistory`, "not sure"
intent, guest semantics, a11y/RTL state matrix, and the premise-correction doc check. Written only
after the evidence runs — never pre-filled with claimed passes.

Measured 2026-12-15: `verification-artifacts/` holds per-epic artifact files (e.g.
`epic-27-lexical-mastery-spine.md`, `epic-28-hsk-dataset.md`). Slice 0 (30.0 docs) landed
2026-12-15; M1 (30.1–30.5) landed 2026-12-15 (30-0…30-5 completed, 30-2…30-4 DB-verified on the
Neon dev branch 2026-12-15; 30-5 `completed` after the 2026-12-15 AC9 re-slice — its former M2
additions are owned by 30.6/30.7). **Scope transfer (recorded 2026-12-15):** the owner moved the
blocked M2 scope to its natural owners — Story 30.6 (preview-both-loops real sample + provider
seam) → Epics 35/38, Story 30.7 (post-gate flow wiring) → Epic 29 — so Epic 30 can close on its M1
scope. Story 30.8 therefore completes now for the M1-delivered evidence; the real-provider
preview-does-not-commit evidence is carried with Story 30.6 to Epics 35/38.

**Files:**

- `docs/issue-implementation/epic-30-goal-based-router/story-30-8-epic-30-verification-artifact.md`
  — **update**: the verification-artifact record (this document — the surviving record)
- `verification-artifacts/epic-30-goal-based-router.md` — **NEW** (local, gitignored): the local
  copy of this record
- epic implementation README + BR README close sections — update: dependency/scope-transfer result +
  carry-forward
- `docs/planning/epics/epic-29.md`, `epic-35.md`, `epic-38.md` — update: moved scope recorded in
  `## Incoming from Epic 30 (recorded 2026-12-15)`

## Implementation Details

### Evidence checklist (M1 scope — completed 2026-12-15)

| Epic AC      | Evidence                                                                                                                                                                                            | Source story     | Gate                                  |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- | ------------------------------------- |
| AC1          | Full 36-row matrix expansion (30 `standard_hsk`, 6 `fast_casual`) + table-test command/exit code                                                                                                    | 30.1             | M1 — verified 2026-12-15              |
| AC2          | `goalObjective = "not_sure"` + `source = "goal_router"` + changeable-later copy                                                                                                                     | 30.1, 30.3, 30.5 | M1 — verified 2026-12-15              |
| AC3 (M1)     | Preview mode read-only: RTL preview/back no decision POST, no storage write; `useLoopPreviews` both `null`, no network call; honest `EmptyState`; commit → one POST + one `goal_router` history row | 30.5             | M1 — verified 2026-12-15              |
| AC3 (M2)     | Real-provider preview-does-not-commit (real sample of both loops)                                                                                                                                   | 30.6             | **Moved to Epics 35/38** (2026-12-15) |
| AC4          | Session-boundary + `LearnerTrackHistory` (`previousTrack = null`); guest session-local evidence                                                                                                     | 30.2, 30.3, 30.4 | M1 (registered), guest local          |
| A11y         | Surface state matrix evidence (RTL + a11y checks)                                                                                                                                                   | 30.5             | M1 — verified 2026-12-15              |
| Premise docs | Epic wording matches corrected premises (no spine `Stepper`, no "Storybook-first", no Epic 28 preview)                                                                                              | 30.0             | M1 — verified 2026-12-15              |

### Record 1 — Full 36-row decision matrix (AC1)

- Command: `npm run test --workspace=@mandarin/shared-constants` (re-run 2026-12-15) — **5 test files
  / 42 tests passed** (exit 0).
- Table test: `packages/shared-constants/src/__tests__/goal-router.test.js` — "asserts all 36 rows of
  the approved matrix (30 standard_hsk, 6 fast_casual)" plus "is deterministic across repeated calls
  and the full 3 × 4 × 3 space". The matrix is `decideGoal` in
  `packages/shared-constants/src/goal-router.js`; the server recomputes and validates
  (`GoalRouterService` unit tests, `POST /v1/goal-router/decisions`).

### Record 2 — Preview-does-not-commit, M1 evidence (AC3, M1 scope)

- **M1 seam:** `useLoopPreviews` (`apps/frontend/src/features/goal-router/hooks/useLoopPreviews.ts`)
  returns `{ isLoading: false, error: false, standardHsk: null, fastCasual: null, retry }` — both
  previews `null`, no network call, no preview endpoint (the proposed `GET /v1/goal-router/preview`
  is not in `ROUTE_PATTERNS` and not implemented).
- **Hook test:** `apps/frontend/src/features/goal-router/hooks/__tests__/useLoopPreviews.test.ts` —
  "returns both previews null with no network call" (spies `fetch` and `XMLHttpRequest.open`, both
  never called).
- **RTL preview/back path:** `GoalRouterWizard.integration.test.tsx` — "renders the computed summary
  and honest EmptyState with no write on preview/back paths" (no decision POST, no storage write,
  honest `EmptyState`).
- **Commit path (one POST, one `goal_router` history row):** RTL "commits once, shows the server
  confirmation, and moves focus to it" + the DB integration test's single-write assertions
  (`tests/integration/goal-router.test.ts` — one `LearnerTrackHistory` row with
  `source: "goal_router"`).
- **Re-run in this pass (2026-12-15):** `npx vitest run src/features/goal-router --project=!storybook`
  in `apps/frontend` — **6 files / 40 tests passed** (exit 0); related route/component/page tests
  (`LearnRoutes.goalRouter.test.tsx`, `GuestUpsell.test.tsx`, `RegisterPage.test.tsx`) — **3 files /
  16 tests passed** (exit 0).
- **Moved (2026-12-15):** the real-provider preview-does-not-commit evidence (real sample of both
  loops from the providers; null provider → honest `EmptyState`; preview endpoint read-only) is
  carried with Story 30.6 to Epics 35 (contract, endpoint/wiring, `standard_hsk` provider, preview
  step) and 38 (`fast_casual` provider). Not claimed here.

### Record 3 — DB evidence (Neon dev branch, 2026-12-15; recorded from the M1 DB-verification run)

- Target: Neon dev branch (PostgreSQL `neondb`, dev — never production). Migration
  `20261215120000_add_goal_router_fields` applied (`prisma migrate deploy` exit 0; `prisma migrate
status` reported "Database schema is up to date!"; `_prisma_migrations` `finished=true`,
  `rolled_back=false`; `information_schema` shows the five `PhaseGate` columns nullable and the 6
  existing rows null on the new fields).
- `RUN_DB_WRITE_TESTS=1`: `apps/backend/tests/integration/goal-router.test.ts` **4/4 passed**;
  `apps/backend/tests/integration/learner-track.test.ts` **1/1 passed**;
  `apps/backend/tests/integration/nest/quiz-progression-parity.test.ts -t "progression"` **41/41
  passed** (includes the authed `GET /v1/progression/phase-gate` full-row read).
- App-level read after a goal-router commit returned the full goal row: `track=standard_hsk`,
  `weeklyStudyHours=5`, `syllabusPreference="2025"`, `goalObjective="certification"`,
  `goalHorizon="3_to_6m"`, `handwritingTolerance="some"`, history rows 1. Cleanup audit: 0 synthetic
  rows, 6 total `PhaseGate` rows, 0 non-null goal fields.
- Session-boundary + history: first choice appends a `LearnerTrackHistory` row with
  `source = "goal_router"`, `previousTrack = null`; a repeat no-ops; a real switch appends a second
  row (AC4). These DB runs were executed earlier on 2026-12-15; they were **not re-run** in this
  docs pass.

### Record 4 — "Not sure" intent evidence (AC2)

- Table/unit evidence: `goal-router.test.js` — "routes 'not sure' to Standard HSK with goalObjective
  not_sure and no syllabus"; `GoalRouterService.test.ts` asserts `goalObjective: "not_sure"`,
  `track: "standard_hsk"`.
- DB evidence (2026-12-15): the integration test proves the "not sure" write stores
  `goalObjective: "not_sure"`, `track: "standard_hsk"` and a `LearnerTrackHistory` row with
  `source = "goal_router"`.
- Copy evidence: RTL "renders the not_sure changeable-later copy on step 4".

### Record 5 — Guest semantics

- Guest commit is device-local only: `localStorage` key `pinyinpal.goalRouter.v1`
  (`apps/frontend/src/features/goal-router/services/goalRouterStorage.ts`, `GOAL_ROUTER_STORAGE_KEY`),
  no server write; sign-in handoff `persistGuestGoalChoice` clears the key only after a successful
  POST.
- Tests: `goalRouterStorage.test.ts` (one documented key; survives a session boundary; reads null
  when absent/corrupt/invalid); RTL "commits a guest choice locally only, shows the saved label +
  GuestUpsell, and links sign-in from the router"; "keeps the guest choice across a session boundary
  and shows it saved on return"; "offers the authenticated handoff, keeps the local choice on
  failure, and clears it after retry succeeds".

### Record 6 — a11y / RTL state matrix

- `apps/frontend/src/pages/__tests__/pages.a11y.test.tsx` auto-includes the `/learn/goal-router`
  route (per the 30-5 record).
- RTL integration covers the surface state matrix: steps 1–4, preview/no-write, commit/retry,
  guest/handoff, register return path, immediate handoff, edited-draft commit, no guard.
- `design:lint` — 0 findings; `design-audit:foundation` — PASS (0/665 page-anatomy findings);
  `design-audit` full run — 271 errors / 394 warnings / 665 findings, the pre-existing KF-006
  baseline (zero goal-router findings). These were recorded in the M1 and Phase 5 gate runs
  (2026-12-15); not re-run in this docs pass.

### Record 7 — Premise-correction doc check (recorded grep, 2026-12-15)

Grep of `docs/planning/epics/epic-30.md` for `Stepper|Storybook-first|Epic 28.*preview|preview.*28`:

- `Stepper` appears only in the corrected-premise text (amendment block `:12`, "do not adopt or
  re-export spine `Stepper`" `:138-139`, close criteria "no spine `Stepper`" `:159`).
- "Storybook-first" appears only in the corrections block (`:12-13`: `"Storybook-first wizard" →
shared-component stories only`).
- Epic 28 appears only as "Epic 28 carries **no** preview content" / "Epic 28 has no preview content"
  (`:13`, `:47`, `:146`) — no preview dependency on Epic 28.
- Result: the epic wording carries the corrected premises; no stale premise remains as a requirement.

### Record 8 — Close record (scope transfer + remaining carry-forward)

- **M1 scope closed here (2026-12-15):** 30-0…30-5 and 30-8 `completed`; AC1/AC2/AC4 verified
  2026-12-15; AC3 verified for its M1 read-only preview scope with the real-sample scope
  transferred.
- **Scope transfer result:** Story 30.6 (preview-both-loops real sample + provider seam) →
  **Epics 35/38**, recorded in `## Incoming from Epic 30 (recorded 2026-12-15)` in
  `docs/planning/epics/epic-35.md` and `docs/planning/epics/epic-38.md`; Story 30.7 (post-gate flow
  wiring) → **Epic 29**, recorded in `docs/planning/epics/epic-29.md` (and cross-referenced in the
  Story 29.6 BR + implementation docs). Both stories are `status: deferred` in the Epic 30 pack with
  ACs unticked.
- **Known limitation / close note (honest):** the design-gate post-implementation browser capture of
  the running app at `/learn/goal-router` was **not captured** (pending in the M1 record); it is not
  claimed in this artifact. No `apps/frontend/src/features/goal-router/docs/design.md` exists (the
  Epic 30 design spec carries the design record).

## Architecture Integration

```
Stories 30.1–30.8 test output ──► story-30-8-epic-30-verification-artifact.md (this record, tracked)
                                        │              └── verification-artifacts/epic-30-goal-based-router.md (local, gitignored)
                                        └──► Epic 30 close record (BR + implementation READMEs)
Moved scope ──► epic-35.md / epic-38.md (30.6) · epic-29.md + Story 29.6 docs (30.7)
```

## Technical Challenges & Solutions

```
Problem:  The real-preview evidence (AC3) could not be produced inside Epic 30: Epics 35/38 own the
          loop composition truth and are unbuilt; no preview endpoint exists.
Solution: Owner-directed scope transfer (2026-12-15) — Story 30.6 moved to Epics 35/38 and Story 30.7
          moved to Epic 29; Epic 30 AC3 reworded to the M1 read-only preview scope; this story records
          the M1 evidence (useLoopPreviews null seam, honest EmptyState, RTL no-POST/no-write, commit
          once) and points to the receiving epics for the real-sample evidence.
Impact:   Epic 30 closes 2026-12-15 on the M1 scope; both receiving epics carry the moved AC summary.
```

```
Problem:  The design-gate browser capture of /learn/goal-router had no captured screenshots.
Solution: Recorded honestly as not captured (known limitation) in this artifact, the BR/impl READMEs
          and the Story 30.5/30.8 notes — no capture is claimed.
Impact:   The close record states the gap rather than fabricating evidence.
```

### Doc Truth-Check

- [x] Endpoints match `ROUTE_PATTERNS` in `packages/shared-constants/src/index.js` (path + verb copied
      verbatim) — verified 2026-12-15: `goalRouterDecisions: "/v1/goal-router/decisions"` (`:38`, POST)
      exists (M1, 30-3); `progressionPhaseGate: "/v1/progression/phase-gate"` (`:19`, GET);
      `toneGateStatus: "/v1/tone-gate/status"` (`:37`, GET); the preview endpoint remains proposed
      (moved to Epics 35/38 with Story 30.6)
- [x] Feature/module/component names verified against `apps/backend/src/modules/` (**17** modules,
      including `goal-router`) and `apps/frontend/src/features/` (**16** features, including
      `goal-router`); `.github/component-registry.json` has **46** components (39 shared)
- [x] Data source (static JSON vs Postgres/API) matches the backing service/repository code —
      goal state and history are Postgres via Prisma (`PhaseGate` + `LearnerTrackHistory`); guest
      choice is `localStorage` `pinyinpal.goalRouter.v1`; evidence is command output + DB integration
      test (opt-in `RUN_DB_WRITE_TESTS=1`)
- [x] All relative markdown links resolve
- [x] Last Updated / Last Update date is current (same commit as the edit) — 2026-12-15

## Testing Implementation

Verification recorded for the M1 scope (story is `completed` 2026-12-15):

| Check                                                                   | Result                                                                                                                                                                                                                                                                                                                     |
| ----------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 36-row matrix evidence (AC1)                                            | **pass** — re-run 2026-12-15: `npm run test --workspace=@mandarin/shared-constants` → 5 files / 42 tests passed (exit 0); 30 `standard_hsk`, 6 `fast_casual`                                                                                                                                                               |
| Preview-does-not-commit M1 evidence (AC3 M1)                            | **pass** — re-run 2026-12-15: `npx vitest run src/features/goal-router --project=!storybook` → 6 files / 40 tests passed; `useLoopPreviews.test.ts` (both `null`, no network call); RTL "renders the computed summary and honest EmptyState with no write on preview/back paths"; commit once → one POST + one history row |
| Real-provider preview-does-not-commit evidence (AC3 M2)                 | **moved** — carried with Story 30.6 to Epics 35/38 (recorded 2026-12-15); not claimed here                                                                                                                                                                                                                                 |
| Session/history + not-sure intent evidence (AC2/AC4)                    | **pass** — Neon dev branch 2026-12-15 (recorded from the M1 DB-verification run, not re-run in this pass): `goal-router.test.ts` 4/4, `learner-track.test.ts` 1/1, `quiz-progression-parity` 41/41; `goalObjective: "not_sure"`, `track: "standard_hsk"`, history `source: "goal_router"`                                  |
| Guest semantics + a11y/RTL evidence                                     | **pass** — localStorage `pinyinpal.goalRouter.v1` + handoff, no server write; `pages.a11y.test.tsx` auto-includes the route; `design:lint` 0; `design-audit:foundation` PASS 0/665; `design-audit` full 271/394/665 pre-existing baseline (recorded from M1/Phase 5 runs; not re-run in this pass)                         |
| Premise-correction doc check                                            | **pass** — recorded grep 2026-12-15 (see Record 7): no spine `Stepper` requirement, no "Storybook-first", no Epic 28 preview dependency                                                                                                                                                                                    |
| Dependency/scope-transfer close record                                  | **pass** — 30-6 → Epics 35/38; 30-7 → Epic 29; carry-forwards recorded in `epic-35.md`, `epic-38.md`, `epic-29.md` (and Story 29.6 docs)                                                                                                                                                                                   |
| Design-gate post-implementation browser capture of `/learn/goal-router` | **not captured** — recorded honestly as a known limitation/close note; no capture is claimed                                                                                                                                                                                                                               |

**Phase 5 close pass (2026-12-15, HEAD `5e98b7cd`, preserved history):** no verification artifact was
written at that pass — Story 30.8 was `planned` (partially M1, fully M2), the Epic 30 close-readiness
was **NOT CLOSED** (recorded in the [implementation README](README.md#phase-5-close--blocked-2026-12-15)),
the design-gate browser capture of `/learn/goal-router` was pending, and AC3 evidence waited for the
Epics 35/38 preview providers. **Later on 2026-12-15** the owner directed the scope transfer (30-6 →
Epics 35/38, 30-7 → Epic 29) and this story completed for the M1 scope; the design-gate browser
capture remains not captured (known limitation).

## Implementation Status

- **Status**: completed — 2026-12-15, M1 scope after the owner-directed scope transfer (30-6 →
  Epics 35/38; 30-7 → Epic 29). The verification-artifact record is this document (surviving record
  per Epic 26 Story 26.8 precedent; `verification-artifacts/` is gitignored). All ACs ticked against
  measured evidence; design-gate browser capture **not captured** (recorded as a known limitation).
- **PR**: #72
- **Merge Date**: 2026-12-15
- **Key Commit**: docs-only record for Story 30.8 on `epic-30-goal-based-router` (close commit
  `docs(epic-30): re-home M2 scope and close epic 30`).

> **Note:** PR / Merge Date stay literal `TBD` until the epic ships as one PR.
