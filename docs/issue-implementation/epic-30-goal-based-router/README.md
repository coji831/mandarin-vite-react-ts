---
purpose: "Epic 30 implementation spec — the goal-based router: Slice 0 docs completed 2026-12-15; 12 owner decisions approved 2026-12-15; M1 (30-1…30-5) unblocked for implementation on Epic 27's track substrate; M2 (30-6 preview, 30-7 post-gate wiring, 30-8 verification) blocked on Epics 35/38 and Story 29-6"
status: in-progress
last-verified: 2026-12-15
type: epic
---

# Epic 30: Goal-Based Router — Implementation

**BR Reference:** [`docs/business-requirements/epic-30-goal-based-router/README.md`](../../business-requirements/epic-30-goal-based-router/README.md)

**Status:** In Progress — Slice 0 (Story 30.0 docs pack, design spec, premise corrections) completed
2026-12-15; 12 owner decisions approved 2026-12-15; M1 (30-1…30-5) unblocked for M1 implementation
on Epic 27's landed track substrate; M2 (30-6…30-8) remains blocked on Epics 35/38 and Story 29-6
(and 29-3/29-5 → 34 → 31 → Q11). No implementation story has started; **phase 5 close — NOT
CLOSED**.

**Last Updated:** December 15, 2026

---

## Epic Summary

**Goal:** ship the goal-based router — the three-question decision matrix, additive storage for
`weeklyStudyHours` / syllabus preference / "not sure" intent, a goal-router API that writes `track`
through `LearnerTrackService.setTrack` with `source = "goal_router"`, guest/session semantics, the
`wizard` surface at `/learn/goal-router`, the preview-both-loops seam, and the verification artifact.

**Key Points:**

- **Slice verdict: M1 is implementable now on Epic 27's substrate; M2 is blocked.** Epic 27 landed
  `PhaseGate.track` (`schema.prisma:279`), append-only `LearnerTrackHistory` (`:305-314`),
  `LEARNING_TRACKS` / `TRACK_SOURCES` (`packages/shared-constants/src/learning-tracks.js:12-25`) and
  `LearnerTrackService.setTrack` as the only writer (`LearnerTrackService.ts:22-52`, exported from
  `ProgressionModule` at `nest/progression.module.ts:59`). Epic 28 carries no preview content
  (`UI: none`), Epics 35/38 are unbuilt, and Story 29-6 (`/learn/tone-gate`) is `planned`.
- **Measured tree (2026-12-15).** `apps/backend/src/modules/` has **16** modules — no `goal-router`
  module; `apps/frontend/src/features/` has **15** features — no goal-router feature.
  `ROUTE_PATTERNS` has no goal-router, track or preview route; `paths.ts` has no goal-router,
  tone-gate or onboarding constant; `.github/page-inventory.json` has **1** wizard entry
  (`/learn/foundations`); `.github/component-registry.json` has **46** components (the 18 in the
  design brief all exist).
- **The source-default trap.** `LearnerTrackService.setTrack(userId, track, source =
TRACK_SOURCES.MANUAL)` defaults `source` to `"manual"` (`:41`); Epic 30 **must** pass
  `TRACK_SOURCES.GOAL_ROUTER` (`"goal_router"`) or every router write is misattributed. The
  repository's `setTrack` is one `prisma.$transaction` (`LearnerTrackRepository.ts:43-44`); the goal
  payload joins that transaction. A same-value set returns `{ changed: false }` with no history row.
- **No storage for the new concepts yet.** `weeklyStudyHours`, `syllabusPreference` and
  `goalObjective` exist nowhere in schema/API/shared types; `GET /v1/progression/phase-gate` already
  returns `track` undocumented (OpenAPI 200 is a bare `type: object`, `openapi.yaml:637-638`).
- **Preview is honest or absent (AC3 is M2).** No preview content exists; the design is a loop-owned
  preview provider seam (Epics 35/38) with an honest `EmptyState` in M1 — never a fabricated sample;
  preview is read-only, only the confirm CTA writes.
- **Design brief materialised; 12 owner decisions approved (2026-12-15).** `wizard`/`focus`, measure
  `wizard` 720px, `ProgressBar` + step-position text (no spine `Stepper`), 18 registry components,
  shared-component stories only, `provenance: none`, route `/learn/goal-router` (owner-approved Q7,
  separate settings card deferred). All 12 owner decisions are APPROVED 2026-12-15 (owner: "approve
  with the recommendation"; owner approved the architect's recommended default on every item; design
  spec §11); no open owner decision remains.

## Technical Overview

The epic delivers four capabilities and one surface:

1. **Decision matrix + shared types (30.1, planned)** — one pure shared module (proposed
   `packages/shared-constants/src/goal-router.js` + `index.d.ts`) with option constants, the timeline
   → hours table, `decideGoal(answers)` and validation; exhaustive 36-row table test (30
   `standard_hsk`, 6 `fast_casual`); typed `LearningTrack` and optional `PhaseGate` fields.
2. **Storage + contract (30.2, planned)** — an additive nullable migration on `PhaseGate` (owner
   decision Q4 approved 2026-12-15, option A1) for `weeklyStudyHours`, `syllabusPreference`,
   `goalObjective` and optional raw answers; shared type alignment; OpenAPI documents the
   phase-gate payload and the proposed goal-router endpoints.
3. **Goal-router API + semantics (30.3, 30.4, planned)** — a proposed decision endpoint (recommended
   `POST /v1/goal-router/decisions`, proposed and not in `ROUTE_PATTERNS`) that validates and
   recomputes the matrix,
   then writes through `LearnerTrackService.setTrack(userId, track, TRACK_SOURCES.GOAL_ROUTER,
goalProfile)` in the single transaction; guest session-local choice + sign-in handoff; registered
   read path via `GET /v1/progression/phase-gate` / `usePhaseGate`.
4. **Surface + preview + gate link (30.5 M1; 30.6, 30.7 M2)** — the `wizard` surface at
   `/learn/goal-router` (four steps, `Step N of 4`), 18 registry components, preview step wired to
   the provider seam with an honest `EmptyState`; the real preview sample (Epics 35/38) and the
   post-gate navigation wiring (Story 29-6) are M2.

The design brief and owner-approved decisions (2026-12-15) live in [design-spec.md](design-spec.md). The BR pack lives
at [`docs/business-requirements/epic-30-goal-based-router/README.md`](../../business-requirements/epic-30-goal-based-router/README.md).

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

Non-trivial challenges recorded at planning time (no implementation has landed yet — implementation
challenges are recorded in the story docs when each story runs):

- **Source attribution trap.** `LearnerTrackService.setTrack` defaults `source = "manual"`
  (`LearnerTrackService.ts:41`). Solution: Story 30.3 passes `TRACK_SOURCES.GOAL_ROUTER` explicitly
  and the integration test asserts `source = "goal_router"`, `previousTrack = null`; a same-value
  re-run returns `{ changed: false }` and appends no history row, so the AC4 test must start from
  `track === null`.
- **`setTrack` is not in the progression module barrel.** `LearnerTrackService` is exported from
  `ProgressionModule` (`nest/progression.module.ts:59`), not from
  `apps/backend/src/modules/progression/index.ts:20-21`. Solution: 30.3 adds the barrel export or
  injects via the module export — a micro-task recorded in the story.
- **No preview content source.** Epic 28 is dataset-only (`UI: none`); Epics 35/38 are unbuilt; no
  preview/sample/loop endpoint exists. Solution: AC3 is M2-gated; the owner-approved B1 provider seam
  (Q9 approved 2026-12-15) returns null until a provider exists and M1 renders an honest `EmptyState`
  — never a fabricated sample.
- **Storage gap and OpenAPI drift.** `weeklyStudyHours`, syllabus preference and "not sure" intent
  exist nowhere; `GET /v1/progression/phase-gate` returns `track` (and `toneGatePassed`)
  undocumented (`openapi.yaml:637-638`). Solution: 30.2 adds the additive storage, aligns the shared
  `PhaseGate` type and documents the payload; the shared `track` stays written only via `setTrack`.
- **HSK naming mismatch.** The tree models `"2025"` and `"2021-draft"` (no HSK 2.0;
  `hsk-word-counts.js:19-24`), and the `HSK_SYLLABUS` flag resolves from the environment once at
  backend module load (`apps/backend/src/config/hsk.ts:12-20`). Solution: the epic wording is
  corrected to the modelled editions; Q3 approved 2026-12-15 (option (a)): offer only `"2025"` (HSK
  3.0) and never present an unmodelled "HSK 2.0" option; per-learner preference is new and Epic 46
  consumes it.
- **Guest semantics.** Guests have no learner row, no `track` in `createGuestPhaseGate()` and no
  history. Solution: Q5 approved 2026-12-15 (option (a)): session-local guest commit + sign-in
  handoff; AC4's history evidence is asserted for registered learners; no guest row is invented.
- **Re-run direction vs Epic 41.** Epic 41's bridge is unidirectional in v1 (`epic-41.md:14`) and
  Story 27-3 BR rule 4 leaves the return-to-`fast_casual` question to Epic 30. Solution: owner
  decision Q6 approved 2026-12-15 (option (a)): the router re-run is allowed either way at record
  level; Fast Casual → Standard routes through Epic 41's bridge when available; the reverse bridge
  stays post-v1 EXP-02.
- **Design premise conflicts** (`Stepper`, "Storybook-first", missing `Incoming from Epic 29`) —
  corrected in `epic-30.md` on 2026-12-15 and recorded in the design spec's premise table.

### Doc Truth-Check

Verified 2026-12-15 against the tree:

- [x] Endpoints match `ROUTE_PATTERNS` in `packages/shared-constants/src/index.js` (path + verb copied
      verbatim) — existing routes cited: `progressionPhaseGate: "/v1/progression/phase-gate"`
      (`:19`; GET `@Get("phase-gate")` `progression-nest.controller.ts:147`, PUT
      `@Put("phase-gate")` `:202`), `toneGateDrills: "/v1/tone-gate/drills"` (`:36`, GET),
      `toneGateStatus: "/v1/tone-gate/status"` (`:37`, GET). `POST /v1/goal-router/decisions` and
      `GET /v1/goal-router/preview` are documented only as **proposed** (not in `ROUTE_PATTERNS`, not
      implemented); no goal-router, track or preview route exists.
- [x] Feature/module/component names verified against `apps/backend/src/modules/` (**16** modules:
      audio, auth, characters, chengyu, foundations, grammar, health, mnemonics, phonetic-clusters,
      progression, quiz, radicals, readers, review, tone-gate, words — no `goal-router`) and
      `apps/frontend/src/features/` (**15** features: auth, character-hub, chengyu, dashboard,
      foundations, grammar, lexical-hub, library, phonetic-clusters, progress, quiz, radicals,
      readers, review, word-hub — no goal-router). All 18 components named in the design brief exist
      in `.github/component-registry.json` (46 components); `Stepper` is not in the registry and is
      not re-exported by `apps/frontend/src/shared/components/index.tsx`.
- [x] Data source (static JSON vs Postgres/API) matches the backing service/repository code — `track`
      is Postgres on Prisma `PhaseGate` (`schema.prisma:279`), written only by
      `LearnerTrackRepository.setTrack` (one `prisma.$transaction`,
      `LearnerTrackRepository.ts:43-44`) and read via the existing
      `GET /v1/progression/phase-gate`; history is Postgres `LearnerTrackHistory`
      (`schema.prisma:305-314`). No preview data source exists; no static sample is claimed.
- [x] All relative markdown links resolve — verified by `npm run check:doc-links` (result recorded in
      the story 30-0 implementation doc).
- [x] Last Updated / Last Update date is current (same commit as the edit) — 2026-12-15

> **Note:** PR / Merge Date / Key Commit stay literal `TBD` until commit, filled same-commit; never
> merge with TBD.

## Technical Implementation

### Architecture

```
Epic 27 substrate (landed)                         Epic 30 (M1 unblocked 2026-12-15; M2 blocked)
──────────────────────────                         ──────────────────
PhaseGate.track String? (schema.prisma:279)  ◄── 30.1 shared matrix + decideGoal (pure, shared-constants)
LearnerTrackHistory (:305-314)                    30.2 additive storage + shared type + OpenAPI
LearnerTrackService.setTrack(userId, track,   ◄── 30.3 goal-router API (proposed POST /v1/goal-router/decisions)
  source = "manual") — ONLY writer                 validates + recomputes → setTrack(..., "goal_router", goalProfile)
  exported by ProgressionModule (:59)             one prisma.$transaction → PhaseGate upsert + history row
GET /v1/progression/phase-gate (full row)     ◄── 30.4 registered read via usePhaseGate; guest session-local
                                                    choice + sign-in handoff (no guest row)
                                                 30.5 /learn/goal-router wizard (wizard/focus, Step N of 4,
                                                    18 registry components, ProgressBar + step text)
Epics 35/38 preview providers (unbuilt)       ──► 30.6 proposed GET /v1/goal-router/preview (read-only)
Story 29-6 /learn/tone-gate (planned)          ──► 30.7 post-gate link wiring (no guard on the router)
                                                 30.8 verification artifact (36-row matrix, no-commit, history,
                                                    intent, guest, a11y)
```

### API Endpoints (if applicable)

**Existing (verbatim from `ROUTE_PATTERNS`):**

- `GET /v1/progression/phase-gate` — `progressionPhaseGate` (`packages/shared-constants/src/index.js:19`);
  `@Get("phase-gate")` in `progression-nest.controller.ts:147`. Returns the full `PhaseGate` row
  (including `track`, `toneGatePassed`, `toneGatePassedAt`); OpenAPI 200 schema is currently a bare
  `type: object` (`openapi.yaml:637-638`) — to be documented in 30.2.
- `PUT /v1/progression/phase-gate` — `@Put("phase-gate")` (`progression-nest.controller.ts:202`);
  accepts only `{phase?, passed?, gateCriteria?}` and **cannot** set `track`.
- `GET /v1/tone-gate/status` — `toneGateStatus` (`ROUTE_PATTERNS:37`), used by 30.7 when the gate
  link lands.

**Proposed (NOT in `ROUTE_PATTERNS`, NOT implemented; endpoint names remain proposed and are set at implementation):**

| Proposed                                 | Auth                                      | Request / response                                                                                                                                                                        | Behaviour                                                                                                                                                                                                                                                                         |
| ---------------------------------------- | ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `POST /v1/goal-router/decisions`         | `RequireAuthGuard` (registered)           | Body: `{ objective, horizon, handwriting, syllabusPreference? }`; response: `{ track, previousTrack, changed, weeklyStudyHours, syllabusPreference, goalObjective, historyEntryCreated }` | Validates answers; enforces syllabus only for certification (default `"2025"`); recomputes `decideGoal`; calls `LearnerTrackService.setTrack(userId, track, "goal_router", goalProfile)` (single transaction); same track → `changed: false`, no history row, goal fields upsert. |
| `GET /v1/goal-router/preview` (M2, 30.6) | `OptionalAuthGuard` or public (read-only) | `{ standardHsk: LoopPreview \| null, fastCasual: LoopPreview \| null }`                                                                                                                   | Read-only; no writes, no `setTrack`; delegates to Epics 35/38 preview providers; null when a provider is absent.                                                                                                                                                                  |

Guests: no server write endpoint; guest commit is frontend local storage only (Q5 approved
2026-12-15 — option (a): session-local + sign-in handoff). Validation errors: structured rejection
for unknown option values, syllabus on non-certification, invalid hours.

### Component Relationships

```
GoalRouterPage (/learn/goal-router, 30.5) — wizard / focus / measure wizard (720px)
  PageShell(archetype="wizard") → PageStack → PageHeader (eyebrow "Step N of 4" + live region)
  → ProgressBar (4 steps) → Box variant="dark" → RadioGroup (choices) → Card (summary / preview)
  → Badge / Chip / Icon (labels, never colour alone) → Button (primary / ghost) / TextLink
  → Spinner / LoadingScreen (loading) → ErrorScreen (submit/preview failure + retry)
  → EmptyState (no preview provider — honest, never fake) → GuestUpsell (guest sign-in handoff)
  → Tabs (optional preview switcher)
  Consumes: shared goal-router constants (30.1, display/prefill only);
            proposed decision endpoint (30.3, confirm CTA only);
            proposed preview endpoint (30.6, read-only);
            GET /v1/progression/phase-gate / usePhaseGate (30.4, registered read);
            GET /v1/tone-gate/status (30.7, post-gate wiring — M2)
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
implementation; M2 (30-6…30-8) remains blocked on Epics 35/38 and Story 29-6 (and 29-3/29-5 → 34 →
31 → Q11). See design spec §11 for the decision record.

### Carry-forward (recorded, deliberately not fixed here)

- **Epics 35/38 preview providers** — AC3's real preview sample (Story 30.6) waits for Epics 35/38 to
  expose read-only `LoopPreview` providers; recorded here and in the design spec.
- **Story 29-6 `/learn/tone-gate` route** — post-gate wiring (Story 30.7) waits for Story 29-6 and
  real pass state from 29-3/29-5 (blocked on 34 → 31 → Q11).
- **Cross-reference gap** — `epic-35.md`, `epic-38.md` and `epic-40.md` consume `track` /
  `weeklyStudyHours` but their dependency lines do not list Epic 30 (only `epic-37.md:44` does); an
  `Incoming from Epic 30` cross-reference should be recorded in those epics at their next docs pass.
- **Settings surface for `HSK_SYLLABUS` / `weeklyStudyHours`** — assigned to Epic 30 by Epic 27's
  receiver table (`docs/business-requirements/epic-27-lexical-mastery-spine/README.md:433`);
  owner-approved deferral (Q7, 2026-12-15: re-run the router for now; no separate settings card).
- **Studied-item definition (Q3/G3)** — `epics-25-49.md:306` residual; owner-approved Q12
  (2026-12-15): no Epic 30 story blocked (a 42-facing definition — `feature-validation-2026.md:89,156`);
  carried as a one-line BR-time note.

## Epic Close — Documentation Duty

| Surface                                | Outcome                                                                                                                                                                                                                                                                            |
| -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `docs/architecture.md`                 | n/a at Slice 0 — no application code changed (docs only); to be re-checked at epic close                                                                                                                                                                                           |
| `README.md`, `apps/*/README.md`        | n/a at Slice 0 — no command, route or feature surface landed                                                                                                                                                                                                                       |
| `docs/knowledge-base/`, `docs/guides/` | none needed at Slice 0 — no extracted struggle (no debugging >3 h, no reusable code pattern yet); the design material is in [design-spec.md](design-spec.md)                                                                                                                       |
| `docs/coverage.md`, `docs/README.md`   | `npm run check:system-map` run 2026-12-15 — result recorded in the story 30-0 implementation doc (Epic 30 BR/impl leaves are excluded by generator design: `scripts/generate-system-map.mjs` includes only `README.md` + `epic-(24\|41)` READMEs in those folders)                 |
| Epic + story docs                      | `epic-30.md` corrected 2026-12-15 (`last-verified` bumped; `status: ratified` kept); 12 owner decisions approved 2026-12-15 (M1 30-1…30-5 unblocked for implementation; M2 30-6…30-8 blocked); BR/impl READMEs + 9 stories per pack; AC boxes unticked (no implementation); PR TBD |
