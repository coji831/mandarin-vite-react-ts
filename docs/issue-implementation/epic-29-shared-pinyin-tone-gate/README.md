---
purpose: "Epic 29 implementation spec — the tone-gate engine and surface, planned as two gated milestones and blocked on 34 → 31 → Q11; Slice 0 docs/spec only"
status: planned
last-verified: 2026-12-14
type: epic
---

# Epic 29: Shared Pinyin & Tone Gate — Implementation

**BR Reference:** [`docs/business-requirements/epic-29-shared-pinyin-tone-gate/README.md`](../../business-requirements/epic-29-shared-pinyin-tone-gate/README.md)

**Status:** Planned — Slice 0 documentation/specification only; implementation blocked on **34 → 31 → Q11**

**Last Update:** December 14, 2026

---

## Epic Summary

**Goal:** ship the server-enforced Shared Pinyin & Tone Gate — a 20-item minimal-pair dataset, the
`toneGatePassed` field and threshold constant, a scoring orchestrator over Epic 31's tone-pair seam
with no fallback path, the `RequireToneGateGuard` + error contract + guest signed token, the guest
attempt budget, the Storybook-first wizard surface and the verification artifact.

**Key Points:**

- **Dependency verdict: WAIT.** The scorer is **Epic 31**, product-gated on the **Q11** validation
  pass and dependent on **Epic 34**'s quota substrate. The chain is **34 → 31 → Q11 → 29**. Only
  Slice 0 (Story 29.0 — docs, design spec, BM-3 doc test) may proceed now; no implementation story
  may start or be marked `completed` until the chain is green.
- **Nothing exists in code yet (measured 2026-12-14).** No tone-gate code, schema field, route, guard,
  threshold or quota counter; no 20-item minimal-pair dataset; no `/study` route. `PhaseGate`
  (`apps/backend/prisma/schema.prisma:253-275`) has `track` but no tone gate; `GATE_THRESHOLDS`
  (`apps/backend/src/config/gate-thresholds.ts`) holds six phase constants and no tone-gate key;
  `ROUTE_PATTERNS` has no tone-gate, scoring or study endpoint.
- **Two gated milestones.** **M1 Gate engine** = 29.1 dataset, 29.2 field + `GATE_THRESHOLDS`, 29.3
  scoring orchestrator (no fallback), 29.4 `RequireToneGateGuard` + error contract + guest signed
  token, 29.5 guest attempt budget. **M2 Gate surface + verification** = 29.6 Storybook-first wizard,
  29.7 verification artifact.
- **The lock is narrow and server-side.** `toneGatePassed` on the learner record (registered) plus a
  server-signed HttpOnly guest gate token; never a client flag. Only track-specific study queues are
  gated; browsing, reading, freeform practice and gate retry stay open. Epics 35/38 build the queues
  that apply the guard (carry-forward recorded in both epics' `Incoming from Epic 29` sections,
  2026-12-14).
- **Epic 29 owns the 20-item dataset.** Epic 28 never built it; the tree holds 6 sandhi `TonePair`
  rows (`schema.prisma:177-187`) only. The 20-drill dataset is inert reference data (no scoring
  fields).
- **Open owner decisions are TBD:** threshold value, `3+3` sub-budget semantics, guest token
  TTL/persistence, route path/position, dataset ownership sign-off, route-level guard placement in
  Epics 35/38, `Stepper` reconciliation, local component registration, and whether spine `Stepper`
  joins the shared barrel.

## Technical Overview

The epic delivers three backend capabilities and one surface:

1. **Reference data** — a 20-item minimal-pair tone-pair dataset seeded via the hash-gated pipeline,
   separate from the 6 existing sandhi `TonePair` rows.
2. **State + threshold** — `toneGatePassed Boolean @default(false)` and `toneGatePassedAt DateTime?`
   on Prisma `PhaseGate` (one hand-written migration), the tone-gate constant(s) in
   `GATE_THRESHOLDS`, and shared `PhaseGate` type alignment in `packages/shared-types/src/index.ts`.
3. **Scoring + enforcement + guest budget** — a gate orchestrator that calls Epic 31's tone-pair
   scoring seam per drill, computes the pass against `GATE_THRESHOLDS`, writes the pass server-side,
   and returns `retry with guidance` naming failing pairs (never a pass when the scorer is
   unavailable); `RequireToneGateGuard` with the `TONE_GATE_REQUIRED` error contract and the
   guest signed token; at most 3 scored guest attempts with the 4th attempt converting to a
   self-check fallback.
4. **Surface** — the gate `wizard` surface (`archetype: wizard`, `mode: focus`, `measure: wizard`),
   resumable, one task per step, composing registry/spine components and reusing Epic 31's
   recording/pitch-overlay UI; Storybook-first.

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
   UI.** Spine-react 0.10.0 ships `Stepper` (not re-exported through
   `apps/frontend/src/shared/components/index.tsx`) and does not ship `AudioTransport`, `Waveform` or
   `ToneContour`; local `ToneContourCard`, `TonePairDrills` and `BlueprintStepper` exist in
   `apps/frontend/src/features/foundations/components/` but are not in `.github/component-registry.json`.
   Alternatives: C2 promote the missing primitives to spine first (external package change, out of
   scope); C3 build local recording/contour components (invents unregistered components, duplicates
   31).
4. **Dataset ownership.** Epic 29 owns the 20-item minimal-pair dataset (Story 29.1) as inert
   reference data; Epic 28 is not reopened.
5. **Shared type alignment.** `packages/shared-types/src/index.ts` `PhaseGate` currently lacks `track`
   and any tone-gate field; Story 29.2 adds the fields the gate relies on.

## Technical Challenges & Solutions

Non-trivial challenges recorded at planning time (the epic has not been implemented yet):

- **No route exists to lock yet (AC1's queue half is cross-epic).** The narrow lock targets
  track-specific study queues, which Epics 35/38 build; `apps/frontend/src/shared/constants/paths.ts`
  has no `/study` constant and `ROUTE_PATTERNS` has no study endpoint. Solution: Epic 29 ships the
  field, the `RequireToneGateGuard`, the `TONE_GATE_REQUIRED` error contract and the guest token;
  Epics 35/38 apply the guard to their queues (carry-forward recorded in `docs/planning/epics/epic-35.md`
  and `epic-38.md`, `Incoming from Epic 29`, 2026-12-14); AC1's queue-half integration test closes
  with the first queue route.
- **Enforcement is two-part (registered vs guest).** Guests have no persisted learner row (a guest
  request carries no verifiable token; `req.userId` is undefined), and BM-3 forbids a client flag.
  Solution: `toneGatePassed` on `PhaseGate` for registered learners; a server-signed HttpOnly token
  validated by the guard for guests; TTL/persistence is an owner decision (TBD).
- **Scorer and quota are unbuilt.** Epic 31 (scorer, Q11-gated) and Epic 34 (quota counters,
  `AICallLog`) do not exist. Solution: dependency verdict WAIT; no fallback scoring path; the guest
  attempt budget consumes 34's quota contract and owns no counters; AC2's test asserts an error, never
  a pass, when the scorer is unavailable.
- **Spine gap.** `AudioTransport`, `Waveform`, `ToneContour` are absent from spine-react 0.10.0 and
  `Stepper` is not re-exported via the shared barrel; local foundations components are unregistered.
  Solution: the design spec names only confirmed components and reuses Epic 31's UI for the drill step;
  reconciliation/registration are owner/designer decisions (TBD).
- **Shared `PhaseGate` type drift.** Prisma `PhaseGate` has `track`; the shared TS interface does not
  (and neither has `toneGatePassed`). Solution: Story 29.2 aligns the shared type additively.

### Doc Truth-Check

- [x] Endpoints match `ROUTE_PATTERNS` in `packages/shared-constants/src/index.js` (path + verb copied
      verbatim) — no tone-gate, scoring or study endpoint exists there (verified 2026-12-14); none is
      documented as existing; only existing routes cited verbatim: `foundationsPinyinTones` =
      `/v1/foundations/data/pinyin-tones`
- [x] Feature/module/component names verified against `apps/backend/src/modules/` (15 modules: audio,
      auth, characters, chengyu, foundations, grammar, health, mnemonics, phonetic-clusters,
      progression, quiz, radicals, readers, review, words — none for scoring/quota/study) and
      `apps/frontend/src/features/` (15 features: auth, character-hub, chengyu, dashboard, foundations,
      grammar, lexical-hub, library, phonetic-clusters, progress, quiz, radicals, readers, review,
      word-hub)
- [x] Data source (static JSON vs Postgres/API) matches the backing service/repository code —
      `TonePair` is Postgres, read via Prisma by `FoundationsService.getPinyinTonesPool`
      (`apps/backend/src/modules/foundations/services/FoundationsService.ts`), seeded from
      `content/seed/phase2/tone-pairs.json` (6 rows); the 20-drill dataset is planned under
      `content/seed/phase2/` (file name fixed at implementation)
- [x] All relative markdown links resolve
- [x] Last Updated / Last Update date is current (same commit as the edit) — 2026-12-14

> **Note:** PR / Merge Date / Key Commit stay literal `TBD` until commit, filled same-commit; never
> merge with TBD.

## Technical Implementation

### Architecture

```
content/seed/phase2/<20-drill dataset> (planned)
        ↓ hash-gated seed
Postgres TonePairDrill (model TBD in 29.1 — no model exists today)
        ↓
Gate scoring orchestrator (29.3) ──calls──► Epic 31 tone-pair scoring seam (unbuilt)
        ↓ aggregates per-pair verdicts, compares GATE_THRESHOLDS
PhaseGate.toneGatePassed / toneGatePassedAt (29.2, registered)
        + server-signed guest gate token (29.4, guest)
        ↓
RequireToneGateGuard (29.4) ──applied by──► Epics 35/38 study-queue routes (unbuilt)
        ↓
Gate wizard surface (29.6) renders server state; client never computes the pass
```

### API Endpoints (if applicable)

**No tone-gate endpoint exists.** `ROUTE_PATTERNS` (`packages/shared-constants/src/index.js`) contains
no tone-gate, scoring, ASR or study entry (verified 2026-12-14). The closest existing routes are:

- `foundationsPinyinTones` — `GET /v1/foundations/data/pinyin-tones` (serves the existing tone-pair
  reference data from Postgres via `FoundationsService.getPinyinTonesPool`).
- `progressionPhaseGate` — `/v1/progression/phase-gate` (existing learner-record route; no tone gate).
- `progressionGates` — `/v1/progression/gates`.
- `quizSandhiDrill` — `/v1/quiz/sandhi-drill/questions`.

Any endpoint introduced by 29.3/29.4 (scoring submit, gate status, guest token issuance) must be
declared in `ROUTE_PATTERNS` in the same commit that adds it; paths are not invented here.

### Component Relationships

- **Planned backend stories:** 29.1 (dataset), 29.2 (`PhaseGate` fields + `GATE_THRESHOLDS` +
  shared type alignment), 29.3 (orchestrator), 29.4 (guard + error contract + guest token), 29.5
  (guest attempt budget).
- **Planned surface story:** 29.6 (`wizard`/focus surface; components per [design-spec.md](design-spec.md)).
- **Verification:** 29.7 (artifact with gate-open/closed matrix, guest quota evidence, BM-3 doc
  assertion, no-fallback test evidence).
- **External epics:** Epic 34 (quota substrate), Epic 31 (scorer + recording/pitch-overlay UI), Q11
  (validation pass), Epic 30 (goal router, runs after the gate), Epics 35/38 (study queues that
  apply the guard).

## Code Review Outcome

**REJECTED (2026-12-14)** — the documentation reviewer returned 7 findings against the Slice 0
documentation pack: **1 high, 2 medium, 4 low**. All seven are fixed in this pass (2026-12-14). No
code exists to review, so implementation review runs when the first M1 story is built (after
34 → 31 → Q11).

| #   | Severity | Finding                                                                                         | Resolution                                                                                                                              |
| --- | -------- | ----------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | High     | Carry-forward claim not recorded in the receiving epics; open-decision TBD contradicted it      | Added `Incoming from Epic 29` to `docs/planning/epics/epic-35.md` and `epic-38.md` (2026-12-14); reconciled the TBD in the Epic 29 docs |
| 2   | Medium   | Stale `packages/shared-types/src/index.ts` line range (`:13-32` vs actual `:13-35`) in 5 places | Updated all 5 citations to `:13-35`                                                                                                     |
| 3   | Medium   | System-map claim and unrecorded `check:system-map` result                                       | Corrected wording (new leaves excluded by generator design) and recorded fresh check results                                            |
| 4   | Low      | Template residue in the BR epic summary (PR/Branch line, scope-authority blockquote)            | Removed the PR/Branch line; moved the premise/baseline prose into `## Background`                                                       |
| 5   | Low      | Leftover template severity placeholder in this table                                            | Replaced with the real review outcome and findings table                                                                                |
| 6   | Low      | Story 29.0 verification table promised results; Doc Truth-Check boxes pre-ticked                | Re-ran the checks and recorded exact results; boxes ticked only for checks run and passing                                              |
| 7   | Low      | Incomplete auth-guard baseline (missing `AuthGuard` and `auth-guard.shared.ts`)                 | Added `AuthGuard` and `auth-guard.shared.ts` to the measured baseline in the four affected docs                                         |

### Carry-forward (recorded, deliberately not fixed here)

- **Epics 35/38 must adopt `RequireToneGateGuard` on their track-specific study-queue routes.**
  Epic 29 ships the guard contract; AC1's queue-half test cannot close until a queue route exists.
  The carry-forward is recorded in `docs/planning/epics/epic-35.md` and `epic-38.md` under
  `Incoming from Epic 29` (2026-12-14); route-level placement lands with each epic's BR.
- **The BM-3 doc test** (Story 29.0) is the one Slice 0 engineering deliverable and lands when the
  commit gate opens.
- **Shared `PhaseGate` type drift** (`track` missing in `packages/shared-types/src/index.ts`) is
  closed by Story 29.2, not here.
- **Open owner decisions** (threshold value, `3+3` sub-budget semantics, guest token TTL, route
  path/position, dataset ownership sign-off, route-level guard placement in Epics 35/38, `Stepper`
  reconciliation, local component registration, `Stepper` barrel re-export) stay TBD; no values are
  invented.
- **Epic 31's status drift** (`docs/README.md` lists Epic 31 as review while `epic-31.md` front-matter
  is `ratified`) is noted, not fixed here — it belongs to the Epic 31 owner.

## Epic Close — Documentation Duty

The Phase 5 surface table in `.github/skills/phase-close-epic/SKILL.md` enumerates what must be
re-verified at close. This epic is not closed; the current state of each surface is recorded below.

| Surface                                | Outcome                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `docs/architecture.md`                 | not updated — no architectural change yet (no code exists); re-check at close                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `README.md`, `apps/*/README.md`        | not updated — no user-facing or command change yet; re-check at close                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `docs/knowledge-base/`, `docs/guides/` | none needed now — no >3h struggle or reusable pattern yet; the design spec is the extracted artifact; extract after M1 if warranted                                                                                                                                                                                                                                                                                                                                                                  |
| `docs/coverage.md`, `docs/README.md`   | `npm run generate:system-map` exit 0 (emit complete: `docs/README.md` 468 lines, `docs/coverage.md` 340 lines); `npm run check:system-map` exit 0 — `System map CHECK PASS — docs/README.md + docs/coverage.md match sources` (2026-12-14). By design the generator includes only the area-index READMEs and the `epic-24` / `epic-41` READMEs (`scripts/generate-system-map.mjs:146,153`; `docs/README.md:137,144`), so the Epic 29 BR/IMP leaves and design-spec are excluded, not added as leaves |
| Epic + story docs                      | BR + IMP pairs created 2026-12-14; every story `planned`; ACs unticked; PR/Merge/Key Commit TBD; design spec created                                                                                                                                                                                                                                                                                                                                                                                 |
