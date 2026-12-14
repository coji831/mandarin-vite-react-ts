---
purpose: "Epic 29 implementation spec — the tone-gate engine and surface: 29-0/29-1/29-2 completed and 29-4 in-progress 2026-12-14, 29-3/29-5 blocked on 34 → 31 → Q11, 29-6/29-7 M2"
status: in-progress
last-verified: 2026-12-14
type: epic
---

# Epic 29: Shared Pinyin & Tone Gate — Implementation

**BR Reference:** [`docs/business-requirements/epic-29-shared-pinyin-tone-gate/README.md`](../../business-requirements/epic-29-shared-pinyin-tone-gate/README.md)

**Status:** In Progress — 29-0/29-1/29-2 completed 2026-12-14 (29-1/29-2 DB-verified on the Neon dev
branch); 29-4 in progress (remaining ACs pending Epics 35/38 queue routes and Story 29-3 issuance);
29-3/29-5 blocked on **34 → 31 → Q11**; 29-6/29-7 planned (M2)

**Last Update:** December 14, 2026

---

## Epic Summary

**Goal:** ship the server-enforced Shared Pinyin & Tone Gate — a 20-item minimal-pair dataset, the
`toneGatePassed` field and threshold constant, a scoring orchestrator over Epic 31's tone-pair seam
with no fallback path, the `RequireToneGateGuard` + error contract + guest signed token, the guest
attempt budget, the gate wizard surface (shared-component stories only; surface state matrix verified
by RTL integration + a11y) and the verification artifact.

**Key Points:**

- **Dependency verdict: WAIT for the scorer (34 → 31 → Q11); non-scorer stories landed 2026-12-14.**
  The scorer is **Epic 31**, product-gated on the **Q11** validation pass and dependent on **Epic 34**'s
  quota substrate. The chain is **34 → 31 → Q11 → 29**. Under the **owner proceed decision
  (2026-12-14)** the non-scorer stories **29-0, 29-1 and 29-2 are `completed`; 29-4 is `in-progress`**
  (implementation landed; 29-1/29-2 DB-verified on the Neon dev branch 2026-12-14; remaining 29-4 ACs
  pending Epics 35/38 queue routes and Story 29-3 issuance); 29-3/29-5 stay `planned` and blocked
  until the chain is green; 29-6/29-7 are M2.
- **Measured tree (2026-12-14).** `apps/backend/src/modules/` has **16** modules including `tone-gate`;
  `apps/frontend/src/features/` has **15** features (no tone-gate feature yet). Prisma `PhaseGate`
  (`apps/backend/prisma/schema.prisma:273`) has `toneGatePassed` (`:283`) / `toneGatePassedAt`
  (`:284`); `GATE_THRESHOLDS` (`apps/backend/src/config/gate-thresholds.ts:31`) holds
  `TONE_GATE_MIN_CORRECT_PAIRS: 16`; `ROUTE_PATTERNS` declares `toneGateDrills` (`:36`) and
  `toneGateStatus` (`:37`). `toneGateAttempts` is not yet declared; no `/study` route exists.
- **Two gated milestones.** **M1 Gate engine** = 29.1 dataset (`completed` — DB-verified), 29.2 field +
  `GATE_THRESHOLDS` (`completed` — migration applied + row defaults verified), 29.3 scoring
  orchestrator (no fallback, `planned`), 29.4 `RequireToneGateGuard` + error contract + guest signed
  token (`in-progress` — landed), 29.5 guest attempt budget (`planned`). **M2 Gate surface +
  verification** = 29.6 gate wizard surface, 29.7 verification artifact (`planned`).
- **The lock is narrow and server-side.** `toneGatePassed` on the learner record (registered) plus a
  server-signed HttpOnly guest gate token; never a client flag. Only track-specific study queues are
  gated; browsing, reading, freeform practice and gate retry stay open. Epics 35/38 build the queues
  that apply the guard (carry-forward recorded in both epics' `Incoming from Epic 29` sections,
  2026-12-14).
- **Epic 29 owns the 20-item dataset (owner-approved 2026-12-14).** Epic 28 never built it; the tree
  holds 6 sandhi `TonePair` rows (`schema.prisma:177-187`) only and the new 20-row `ToneGateDrill`
  (`content/seed/phase2/tone-gate-drills.json`, `gate-01`…`gate-20`, inert).
- **Owner decisions recorded 2026-12-14 (no owner TBDs remain):** threshold
  `TONE_GATE_MIN_CORRECT_PAIRS = 16`; `3+3` semantics (gate's 3 scored attempts are its own cap; 4th =
  0 scorer calls → self-check); guest token (`toneGateToken`, `{ scope: "tone_gate", env }`, 24 h TTL,
  SameSite=Lax, Secure outside dev); route `/learn/tone-gate`; dataset ownership; guard placement in
  Epics 35/38 (study-queue routes only); design gate (`ProgressBar` over `Stepper`, shared-component
  stories only, no local registration, `provenance: none`).

## Technical Overview

The epic delivers three backend capabilities and one surface:

1. **Reference data (landed, 29-1)** — a 20-item minimal-pair tone-pair dataset
   (`content/seed/phase2/tone-gate-drills.json`, `gate-01`…`gate-20`) seeded via the hash-gated
   pipeline into Postgres `ToneGateDrill`, separate from the 6 existing sandhi `TonePair` rows;
   served by `GET /v1/tone-gate/drills`.
2. **State + threshold (landed, 29-2)** — `toneGatePassed Boolean @default(false)` and
   `toneGatePassedAt DateTime?` on Prisma `PhaseGate` (hand-written additive migration
   `20261214122000_add_tone_gate_passed`), `GATE_THRESHOLDS.TONE_GATE_MIN_CORRECT_PAIRS = 16`, and
   shared `PhaseGate` type alignment in `packages/shared-types/src/index.ts` (optional additive
   `track`, `toneGatePassed`, `toneGatePassedAt`).
3. **Scoring + enforcement + guest budget** — **enforcement landed (29-4):** `RequireToneGateGuard`
   with the `TONE_GATE_REQUIRED` error contract, `ToneGateTokenService` guest signed token,
   `ToneGatePassRepository`, `GuardsModule`/`SharedModule` wiring and `GET /v1/tone-gate/status`.
   **Planned:** the gate orchestrator (29-3) that calls Epic 31's tone-pair scoring seam per drill,
   computes the pass against `GATE_THRESHOLDS`, writes the pass server-side, and returns `retry with
guidance` naming failing pairs (never a pass when the scorer is unavailable); at most 3 scored
   guest attempts with the 4th attempt converting to a self-check fallback (29-5).
4. **Surface (planned, 29-6)** — the gate `wizard` surface (`archetype: wizard`, `mode: focus`,
   `measure: wizard`; route `/learn/tone-gate`), resumable, one task per step, composing 14 registry
   components (`ProgressBar` + step-position text, no spine `Stepper`) and reusing Epic 31's
   recording/pitch-overlay UI via a provider slot; shared-component stories only, surface state matrix
   verified by RTL integration + a11y (no page/feature story).

The design brief and confirmed component list live in [design-spec.md](design-spec.md).

## Architecture Decisions

1. **A1 — Registered learner field + guest signed token.** `toneGatePassed` / `toneGatePassedAt` on
   Prisma `PhaseGate` for registered learners; a server-signed HttpOnly short-TTL gate token for
   guests, validated by the guard. Rationale: one persisted source of truth for registered learners
   (the learner record BM-3 names), server-verifiable guest pass with zero guest schema, narrow lock
   on queue routes only. Alternatives: A2 guest row keyed by a device identifier (couples to 34's
   identity, adds schema); A3 registered-only (breaks BM-3's "every visitor, guest included, may pass
   it"); client boolean (forbidden).
2. **B1 — Orchestrator over 31's tone-pair seam.** Epic 29 calls 31's scoring seam per drill and owns
   aggregation, threshold comparison and guidance; 31 owns per-drill scoring. Alternatives: B2 a batch
   tone-pair endpoint on 31 (blurs ownership of the gate rule); B3 a local fallback scorer (forbidden
   by the epic and BM-3; AC2 asserts its absence).
3. **C1 — Epic 29 owns the gate wizard surface; drill step reuses Epic 31's recording/pitch-overlay
   UI via a provider slot.** Spine-react 0.10.0 ships `Stepper` (not re-exported through
   `apps/frontend/src/shared/components/index.tsx`) and does not ship `AudioTransport`, `Waveform` or
   `ToneContour`; local `ToneContourCard`, `TonePairDrills` and `BlueprintStepper` exist in
   `apps/frontend/src/features/foundations/components/` but are not in `.github/component-registry.json`.
   The design gate (owner-approved 2026-12-14) resolves the surface: `ProgressBar` + step-position text
   (`PageHeader` eyebrow "Step N of 4" + live region) instead of spine `Stepper`; 14 registry
   components; no spine `Stepper` re-export; no local component registration; shared-component stories
   only (no page/feature story; surface states via RTL integration + a11y); Epic 31's recording/pitch
   overlay via a provider slot; `provenance: none`.
   Alternatives: C2 promote the missing primitives to spine first (external package change, out of
   scope); C3 build local recording/contour components (invents unregistered components, duplicates
   31).
4. **Dataset ownership (owner-approved 2026-12-14; landed in 29-1).** Epic 29 owns the 20-item
   minimal-pair dataset (`content/seed/phase2/tone-gate-drills.json`, `gate-01`…`gate-20`; Prisma
   `ToneGateDrill`) as inert reference data; Epic 28 is not reopened.
5. **Shared type alignment (closed in 29-2).** `packages/shared-types/src/index.ts:13-49` `PhaseGate`
   now carries optional additive `track?`, `toneGatePassed?`, `toneGatePassedAt?`; `isPhaseGate` is
   unchanged so existing fixtures stay valid.
6. **Threshold (owner-approved 2026-12-14; landed in 29-2).**
   `GATE_THRESHOLDS.TONE_GATE_MIN_CORRECT_PAIRS = 16` (16 of 20 = 80%); pass =
   `correctPairs >= threshold`; single home, never hard-coded.
7. **Guest token (owner-approved 2026-12-14; landed in 29-4).** HttpOnly cookie `toneGateToken`,
   signed claims `{ scope: "tone_gate", env }`, TTL 24 h (`TONE_GATE_TOKEN_TTL_SECONDS = 86400`),
   SameSite=Lax, Secure outside dev; issuance-on-pass belongs to 29-3.
8. **Guard placement (owner-approved 2026-12-14).** `RequireToneGateGuard` is mounted on track-specific
   study-queue routes only (`@UseGuards(OptionalAuthGuard, RequireToneGateGuard)`); Epics 35/38 adopt it
   (carry-forward in `epic-35.md` / `epic-38.md`).
9. **Design gate (owner-approved 2026-12-14).** `ProgressBar` + step-position text over spine `Stepper`;
   shared-component stories only; no local component registration; 14 registry components; Epic 31
   recording/pitch-overlay UI via a provider slot; `provenance: none`; route `/learn/tone-gate`.

## Technical Challenges & Solutions

Non-trivial challenges from planning and from the landed 29-0/29-1/29-2/29-4 implementation:

- **No route exists to lock yet (AC1's queue half is cross-epic).** The narrow lock targets
  track-specific study queues, which Epics 35/38 build; `apps/frontend/src/shared/constants/paths.ts`
  has no `/study` constant and `ROUTE_PATTERNS` has no study endpoint. Solution: Epic 29 shipped the
  field, the `RequireToneGateGuard`, the `TONE_GATE_REQUIRED` error contract and the guest token
  (29-2/29-4); Epics 35/38 apply the guard to their queues (carry-forward recorded in
  `docs/planning/epics/epic-35.md` and `epic-38.md`, `Incoming from Epic 29`, 2026-12-14); AC1's
  queue-half integration test closes with the first queue route.
- **Enforcement is two-part (registered vs guest).** Guests have no persisted learner row (a guest
  request carries no verifiable token; `req.userId` is undefined), and BM-3 forbids a client flag.
  Solution: `toneGatePassed` on `PhaseGate` for registered learners; a server-signed HttpOnly token
  validated by the guard for guests. Owner-approved 2026-12-14: HttpOnly `toneGateToken`, signed
  `{ scope: "tone_gate", env }`, TTL 24 h (`TONE_GATE_TOKEN_TTL_SECONDS = 86400`), SameSite=Lax,
  Secure outside dev; landed in 29-4.
- **Scorer and quota are unbuilt.** Epic 31 (scorer, Q11-gated) and Epic 34 (quota counters,
  `AICallLog`) do not exist. Solution: dependency verdict WAIT for 29-3/29-5; only the non-scorer
  stories landed under the owner proceed decision; no fallback scoring path; the guest attempt budget
  consumes 34's quota contract and owns no counters; AC2's test asserts an error, never a pass, when
  the scorer is unavailable.
- **Guard ↔ tone-gate module circular dependency (29-4).** `GuardsModule` needs the `PhaseGate` read
  and token service, while `ToneGateModule` imports `GuardsModule` for `OptionalAuthGuard`. Solution:
  `ToneGatePassRepository` and `ToneGateTokenService` live in `src/shared/infrastructure/` and are
  provided/exported by `SharedModule`; `GuardsModule` already imports `SharedModule`, so no cycle
  exists and Prisma stays behind the repository abstraction.
- **Optional-auth coverage inventory (29-4).** Adding `GET /v1/tone-gate/status` with
  `OptionalAuthGuard` would trip the Story 25-1 static inventory. Solution: the route row was added to
  `OPTIONAL_AUTH_ROUTES` in the same commit (guest cookie branch, registered DB branch), and
  `optional-auth-coverage.test.ts` passes (11 tests).
- **Seed-count gate and manifest ripple (29-1).** The new `ToneGateDrill` table changes
  `EXPECTED_TABLE_COUNTS` 26→27; `verify-seed-counts.test.ts` asserts 27 tables and the reduced fixture
  adds `ToneGateDrill: 20`. `runChecksumGeneration` now counts object-envelope files' primary item
  collection so regenerating `manifest.json` preserves existing entries and adds
  `tone-gate-drills.json: 20`.
- **Hand-written migrations; DB checks verified on the Neon dev branch (29-1/29-2, 2026-12-14).**
  `prisma migrate dev` refuses on this repo, so migrations are additive hand-written SQL with a
  commented reversal, validated by `prisma validate` + schema/migration assertion tests. Under the
  owner direction the DB-dependent checks ran on the Neon **dev** branch (isolated from prod) with
  `prisma migrate deploy` only: both Epic 29 migrations applied (status up to date), seed ran twice
  with `ToneGateDrill: 0 inserted, 20 unchanged` on the second run, DB counts read `ToneGateDrill` =
  20 / `TonePair` = 6, all 6 existing `PhaseGate` rows read `toneGatePassed = false` /
  `toneGatePassedAt = null`, `tone-gate-seed.test.ts` (with `RUN_DB_WRITE_TESTS=1`) passed 1/1,
  `foundations-service.test.ts` passed 4/4, and `db:verify:pipeline:phase2` passed 31/31.
  `db:verify:counts` passes every Epic 29 check; its sole ❌ is the pre-existing dev `User` count 12
  vs expected 2.
- **Spine gap.** `AudioTransport`, `Waveform`, `ToneContour` are absent from spine-react 0.10.0 and
  `Stepper` is not re-exported via the shared barrel; local foundations components are unregistered.
  Solution: the design gate (owner-approved 2026-12-14) names only the 14 registry components
  (`ProgressBar` + step-position text, no spine `Stepper`), no local registration, and reuses Epic 31's
  UI for the drill step via a provider slot.
- **Shared `PhaseGate` type drift.** Prisma `PhaseGate` has `track`; the shared TS interface did not
  (and neither had `toneGatePassed`). Solution: Story 29.2 aligned the shared type additively
  (`track?`, `toneGatePassed?`, `toneGatePassedAt?`); `isPhaseGate` unchanged.

### Doc Truth-Check

- [x] Endpoints match `ROUTE_PATTERNS` in `packages/shared-constants/src/index.js` (path + verb copied
      verbatim) — verified 2026-12-14: `toneGateDrills: "/v1/tone-gate/drills"` (`:36`, GET, public) and
      `toneGateStatus: "/v1/tone-gate/status"` (`:37`, GET, `OptionalAuthGuard`) match
      `ToneGateNestController`; `ERROR_MESSAGES.TONE_GATE_REQUIRED` (`:160`). `toneGateAttempts` is
      **not** in `ROUTE_PATTERNS` and is documented only as a 29-3 decision, never as existing; no
      scoring or study endpoint exists; existing routes cited verbatim: `foundationsPinyinTones` =
      `/v1/foundations/data/pinyin-tones`, `progressionPhaseGate`, `progressionGates`, `quizSandhiDrill`
- [x] Feature/module/component names verified against `apps/backend/src/modules/` (**16** modules:
      audio, auth, characters, chengyu, foundations, grammar, health, mnemonics, phonetic-clusters,
      progression, quiz, radicals, readers, review, **tone-gate**, words — no ASR/scoring or quota
      module) and `apps/frontend/src/features/` (**15** features: auth, character-hub, chengyu,
      dashboard, foundations, grammar, lexical-hub, library, phonetic-clusters, progress, quiz,
      radicals, readers, review, word-hub — no tone-gate feature yet)
- [x] Data source (static JSON vs Postgres/API) matches the backing service/repository code —
      `ToneGateDrill` is Postgres, seeded from `content/seed/phase2/tone-gate-drills.json` (20 rows,
      `gate-01`…`gate-20`) and read via Prisma by `ToneGateRepository.findAllDrills`
      (`ToneGateService.getDrills` → `GET /v1/tone-gate/drills`); `PhaseGate.toneGatePassed` is read via
      `ToneGatePassRepository.isToneGatePassed`; `TonePair` remains Postgres, read via Prisma by
      `FoundationsService.getPinyinTonesPool` from `content/seed/phase2/tone-pairs.json` (6 rows)
- [x] All relative markdown links resolve
- [x] Last Updated / Last Update date is current (same commit as the edit) — 2026-12-14

> **Note:** PR / Merge Date / Key Commit stay literal `TBD` until commit, filled same-commit; never
> merge with TBD.

## Technical Implementation

### Architecture

```
content/seed/phase2/tone-gate-drills.json (20 rows, gate-01…gate-20) — landed 29-1
        ↓ hash-gated seed (syncTable)
Postgres ToneGateDrill (inert, no scoring fields) — landed 29-1
        ↓ ToneGateRepository.findAllDrills() → ToneGateService.getDrills()
GET /v1/tone-gate/drills (public) — landed 29-1
        ↓ consumer
Gate scoring orchestrator (29.3, planned) ──calls──► Epic 31 tone-pair scoring seam (unbuilt)
        ↓ aggregates per-pair verdicts, compares GATE_THRESHOLDS.TONE_GATE_MIN_CORRECT_PAIRS (16)
PhaseGate.toneGatePassed / toneGatePassedAt (landed 29-2, registered)
        + HttpOnly toneGateToken (ToneGateTokenService, landed 29-4, guest)
        ↓ read by
RequireToneGateGuard (landed 29-4) ──applied by──► Epics 35/38 study-queue routes (unbuilt)
        ↓
GET /v1/tone-gate/status ({ passed }) — landed 29-4
Gate wizard surface (29.6, planned) renders server state; client never computes the pass
```

### API Endpoints (if applicable)

Implemented tone-gate endpoints (verified 2026-12-14, copied verbatim from `ROUTE_PATTERNS`,
`packages/shared-constants/src/index.js`):

- `toneGateDrills` — `GET /v1/tone-gate/drills` (public; `ToneGateNestController.getDrills`,
  `@Controller("v1/tone-gate")` + `@Get("drills")`). Returns the 20 inert `ToneGateDrillDto` items from
  Postgres `ToneGateDrill` via `ToneGateService.getDrills` → `ToneGateRepository.findAllDrills`.
- `toneGateStatus` — `GET /v1/tone-gate/status` (`OptionalAuthGuard`;
  `ToneGateNestController.getStatus` → `ToneGateService`). Returns `{ passed: boolean }`: registered
  callers read `PhaseGate.toneGatePassed` via `ToneGatePassRepository.isToneGatePassed`; guests verify
  the server-signed HttpOnly `toneGateToken` cookie via `ToneGateTokenService.isValidToken`. No scores
  exposed.

Related existing routes (unchanged): `foundationsPinyinTones` — `GET /v1/foundations/data/pinyin-tones`
(Postgres `TonePair` via `FoundationsService.getPinyinTonesPool`); `progressionPhaseGate` —
`/v1/progression/phase-gate`; `progressionGates` — `/v1/progression/gates`; `quizSandhiDrill` —
`/v1/quiz/sandhi-drill/questions`.

**Planned (not implemented, not in `ROUTE_PATTERNS` yet):** `toneGateAttempts =
"/v1/tone-gate/attempts"` (POST, `OptionalAuthGuard`) is the owner-approved decision for Story 29-3 and
must be declared in `ROUTE_PATTERNS` in the same commit that adds it. No study-queue endpoint exists.

### Component Relationships

- **Completed backend stories (2026-12-14):** 29.1 (dataset + `tone-gate` module +
  `GET /v1/tone-gate/drills`), 29.2 (`PhaseGate` fields + `GATE_THRESHOLDS.TONE_GATE_MIN_CORRECT_PAIRS`
  - shared type alignment), 29.4 (`RequireToneGateGuard` + `TONE_GATE_REQUIRED` + guest token +
    `GET /v1/tone-gate/status`).
- **Planned backend stories:** 29.3 (orchestrator; endpoint decision `toneGateAttempts =
"/v1/tone-gate/attempts"`), 29.5 (guest attempt budget).
- **Planned surface story:** 29.6 (`wizard`/focus surface at `/learn/tone-gate`; 14 registry
  components per [design-spec.md](design-spec.md); shared-component stories only, surface states via
  RTL integration + a11y).
- **Verification:** 29.7 (artifact with gate-open/closed matrix, guest quota evidence, BM-3 doc
  assertion, no-fallback test evidence).
- **External epics:** Epic 34 (quota substrate), Epic 31 (scorer + recording/pitch-overlay UI), Q11
  (validation pass), Epic 30 (goal router, runs after the gate), Epics 35/38 (study queues that
  apply the guard).

## Code Review Outcome

### Documentation pack review — REJECTED (2026-12-14)

**REJECTED (2026-12-14)** — the documentation reviewer returned 7 findings against the Slice 0
documentation pack: **1 high, 2 medium, 4 low**. All seven were fixed in that pass (2026-12-14).

| #   | Severity | Finding                                                                                         | Resolution                                                                                                                              |
| --- | -------- | ----------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | High     | Carry-forward claim not recorded in the receiving epics; open-decision TBD contradicted it      | Added `Incoming from Epic 29` to `docs/planning/epics/epic-35.md` and `epic-38.md` (2026-12-14); reconciled the TBD in the Epic 29 docs |
| 2   | Medium   | Stale `packages/shared-types/src/index.ts` line range (`:13-32` vs actual `:13-35`) in 5 places | Updated all 5 citations to `:13-35`; corrected to `:13-49` in the 2026-12-14 implementation-review fix pass                             |
| 3   | Medium   | System-map claim and unrecorded `check:system-map` result                                       | Corrected wording (new leaves excluded by generator design) and recorded fresh check results                                            |
| 4   | Low      | Template residue in the BR epic summary (PR/Branch line, scope-authority blockquote)            | Removed the PR/Branch line; moved the premise/baseline prose into `## Background`                                                       |
| 5   | Low      | Leftover template severity placeholder in this table                                            | Replaced with the real review outcome and findings table                                                                                |
| 6   | Low      | Story 29.0 verification table promised results; Doc Truth-Check boxes pre-ticked                | Re-ran the checks and recorded exact results; boxes ticked only for checks run and passing                                              |
| 7   | Low      | Incomplete auth-guard baseline (missing `AuthGuard` and `auth-guard.shared.ts`)                 | Added `AuthGuard` and `auth-guard.shared.ts` to the measured baseline in the four affected docs                                         |

### Implementation review — REJECTED (2026-12-14)

**REJECTED (2026-12-14)** — the code reviewer returned **14 findings (1 high, 6 medium, 7 low)** against
the landed non-scorer stories and their docs. The code fixes are committed in `684b9b8a`
(29-1: drill-migration test, pipeline-counting test + validation entry, verify-seed-counts header,
openapi `/v1/tone-gate/drills`) and `5d84b4a8` (29-4: record-cast removal, openapi
`/v1/tone-gate/status`, header comments, `apps/backend/docs/api/README.md` 56 route paths); the
documentation fixes are in `docs(epic-29): fix review truth-check findings` (this commit). Re-review is
pending. The raw findings are grouped below by fix.

| #   | Severity | Finding (grouped)                                                                                           | Resolution                                                                                                                                                                                                                             |
| --- | -------- | ----------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | High     | AC honesty for 29-4: AC2 (queue half) and AC3 (issuance-on-pass) ticked though partially deferred           | Unticked AC2/AC3 as partially delivered; story status `in-progress` in BR + IMP; remaining work recorded (Epics 35/38; Story 29-3)                                                                                                     |
| 2   | Medium   | AC honesty for 29-1: AC1 seeded-table count unverified (DB test skipped)                                    | Unticked AC1 as partially delivered; status `in-progress` in BR + IMP; DB-pending recorded alongside AC4. Closed 2026-12-14 by Neon dev-branch DB verification (AC1/AC4 ticked, status `completed`)                                    |
| 3   | Medium   | AC honesty for 29-2: AC1 "existing rows read `false`" while migration apply was unrun                       | Unticked AC1 as partially delivered; status `in-progress` in BR + IMP; migration apply recorded as pending. Closed 2026-12-14 by Neon dev-branch migration apply + row query (AC1 ticked, status `completed`)                          |
| 4   | Medium   | Stale `packages/shared-types/src/index.ts` `PhaseGate` range `:13-35` (now `:13-49`)                        | Updated every Epic 29 citation to `:13-49` (BR/IMP READMEs, design-spec, 29-2 stories); prior review-table row annotated                                                                                                               |
| 5   | Medium   | Stale carry-forward in `epic-35.md` / `epic-38.md` ("Epic 29 ships the guard, blocked on 34 → 31 → Q11")    | Updated: guard, error contract, guest token and pass repository are in the tree (`b771b3b4`, fixes `5d84b4a8`); only 29-3 and 29-5 remain blocked                                                                                      |
| 6   | Medium   | `Key Commit: TBD` in 8 story docs (BR + IMP for 29-0/29-1/29-2/29-4)                                        | Backfilled `11877874`, `b08577f4` (+ fix `684b9b8a`), `a5d1cbcf`, `b771b3b4` (+ fix `5d84b4a8`)                                                                                                                                        |
| 7   | Medium   | `docs/coverage.md` tone-gate "no API spec" vs existing OpenAPI entries; `api/README.md` 56 paths unverified | Verified `docs/coverage.md` is generated (`collectBackendModules` `apiSpecModules` = auth/audio/health only) — re-ran generator, not hand-edited; verified `openapi.yaml` has 56 path items incl. both tone-gate routes and 16 modules |
| 8   | Low      | System-map line counts disagreeing (460/326 vs 468/340)                                                     | Re-ran `npm run generate:system-map` and `npm run check:system-map`; recorded 460/326 in this README and the 29-0 IMP doc                                                                                                              |
| 9   | Low      | Story 29-7 stale "BM-3 doc assertion (Vitest) — not run (blocked)"                                          | Updated to delivered by 29-0 (`apps/backend/scripts/__tests__/bm3-tone-gate-wording.test.ts`, 6 tests passed, 2026-12-14)                                                                                                              |
| 10  | Low      | Stale Code Review Outcome note ("No code exists to review")                                                 | Replaced with the implementation-review outcome, fix commits and this resolution table (re-review pending)                                                                                                                             |

### Carry-forward (recorded, deliberately not fixed here)

- **Epics 35/38 must adopt `RequireToneGateGuard` on their track-specific study-queue routes.**
  Epic 29 ships the guard contract; AC1's queue-half test cannot close until a queue route exists.
  The carry-forward is recorded in `docs/planning/epics/epic-35.md` and `epic-38.md` under
  `Incoming from Epic 29` (2026-12-14); route-level placement lands with each epic's BR.
- **The BM-3 doc test** (Story 29.0) was delivered 2026-12-14 (`11877874`; 6 tests pass).
- **Shared `PhaseGate` type drift** (`track` missing in `packages/shared-types/src/index.ts`) was
  closed by Story 29.2 (`a5d1cbcf`).
- **Owner decisions** (threshold, `3+3` sub-budget semantics, guest token TTL, route path/position,
  dataset ownership, route-level guard placement in Epics 35/38, `Stepper` reconciliation, local
  component registration, `Stepper` barrel re-export) were all recorded 2026-12-14 — no owner TBDs
  remain. 29-3/29-5 remain blocked on 34 → 31 → Q11.
- **DB-dependent checks verified 2026-12-14** against the Neon dev branch (isolated from prod):
  migration apply + existing-row defaults (29-2) and seed counts + idempotency (29-1) are verified;
  `db:verify:counts` still reports the pre-existing dev `User` count drift (12 vs expected 2), noted
  and left untouched (no destructive operations).
- **Epic 31's status drift** (`docs/README.md` lists Epic 31 as review while `epic-31.md` front-matter
  is `ratified`) is noted, not fixed here — it belongs to the Epic 31 owner.

## Epic Close — Documentation Duty

The Phase 5 surface table in `.github/skills/phase-close-epic/SKILL.md` enumerates what must be
re-verified at close. This epic is not closed; the current state of each surface is recorded below.

| Surface                                | Outcome                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `docs/architecture.md`                 | updated 2026-12-14 — backend module count 15→16 (`tone-gate`) in the module list; `Last Updated` bumped. `apps/backend/docs/design.md` likewise updated (module tree + 16-module counts, `last-verified` bumped) to clear the system-map count-truth flag                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `README.md`, `apps/*/README.md`        | not updated — no user-facing or command change yet; re-check at close                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `docs/knowledge-base/`, `docs/guides/` | none needed now — no >3h struggle or reusable pattern yet; the design spec is the extracted artifact; extract after M1 if warranted                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `docs/coverage.md`, `docs/README.md`   | `npm run generate:system-map` exit 0 (emit complete: `docs/README.md` 460 lines, `docs/coverage.md` 326 lines; re-run 2026-12-14); `npm run check:system-map` exit 0 — `System map CHECK PASS — docs/README.md + docs/coverage.md match sources`, `✓ no linkage/count-truth findings` (2026-12-14). By design the generator includes only the area-index READMEs and the `epic-24` / `epic-41` READMEs (`scripts/generate-system-map.mjs:146,153`; `docs/README.md:137,144`), so the Epic 29 BR/IMP leaves and design-spec are excluded, not added as leaves. The tone-gate "no API spec" coverage flag is generator-owned (`collectBackendModules` `apiSpecModules` = auth/audio/health, the per-module domain API files) even though `src/shared/docs/openapi.yaml` carries `GET /v1/tone-gate/drills` and `GET /v1/tone-gate/status`; it is not hand-edited |
| Epic + story docs                      | BR + IMP pairs created 2026-12-14; 29-0/29-1/29-2 `completed` (29-1/29-2 DB-verified on the Neon dev branch 2026-12-14: migration apply, row defaults, seed counts/idempotency, integration tests); 29-4 `in-progress` (remaining ACs unticked: AC2 queue half Epics 35/38 and AC3 issuance-on-pass Story 29-3); 29-3/29-5/29-6/29-7 `planned`; ACs ticked only for checks run; Key Commit backfilled in all 8 story docs (fix commits `684b9b8a`, `5d84b4a8` recorded); PR/Merge TBD; design spec + Phase 2 design gate recorded                                                                                                                                                                                                                                                                                                                              |
