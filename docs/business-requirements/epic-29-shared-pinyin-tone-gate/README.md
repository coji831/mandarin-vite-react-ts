---
purpose: "Epic 29 business requirements — the shared Pinyin & tone gate: one-time foundation prerequisite scored on 20 minimal tone-pair drills; 29-0/29-1/29-2/29-4 completed (29-4 re-sliced 2026-12-15), 29-3/29-5 blocked on 34 → 31 → Q11, 29-6/29-7 planned"
status: in-progress
last-verified: 2026-12-15
type: epic
---

# Epic 29: Shared Pinyin & Tone Gate

## Epic Summary

**Goal:** every learner, guest included, passes one short pronunciation foundation — Pinyin initials and
finals, the four tones plus neutral, and 20 minimal-pair tone-pair drills — before track-specific study
queues open, with the pass enforced server-side on the learner record.

**Key Points:**

- **Dependency verdict: WAIT for the scorer (34 → 31 → Q11); non-scorer stories landed 2026-12-14.**
  The scorer is **Epic 31**, product-gated on the Q11 validation pass and needing **Epic 34**'s quota
  substrate; the chain is **34 → 31 → Q11 → 29**. Under the **owner proceed decision (2026-12-14)** the
  owner approved the User Preview Gate and directed implementing the non-scorer stories in order, one
  commit per story — **29-0, 29-1 and 29-2 are `completed`; 29-4 is `completed` for its delivered scope
  (re-sliced 2026-12-15)** (implementation landed: tone-gate module, `ToneGateDrill` dataset,
  `PhaseGate` fields + `GATE_THRESHOLDS.TONE_GATE_MIN_CORRECT_PAIRS = 16`, `RequireToneGateGuard` +
  guest token; 29-1/29-2 DB checks verified on the Neon dev branch 2026-12-14; 29-4's queue-half
  route-matrix moved to Epics 35/38 and issuance-on-pass moved to Story 29-3 on 2026-12-15). **29-3** (scoring
  orchestrator) and **29-5** (guest attempt budget) remain `planned` and blocked until 34 → 31 → Q11
  are green; **29-6/29-7** are M2.
- **The gate measures audio or it does not ship.** A gate that measures nothing is worse than no gate
  (BM-3, `business-model.md:147`). The score comes from 31's tone-pair scoring seam; Epic 29 owns the
  aggregation, the threshold, and the guidance that names the failing tone pairs. There is **no fallback
  scoring path** — when the scorer is unavailable the gate errors, never passes.
- **The lock is narrow and server-side.** BM-3 permits one one-time foundation prerequisite: only
  track-specific study queues are gated; browsing, reading, freeform practice and gate retry stay open.
  Enforcement is `tone_gate_passed` on the learner record (`PhaseGate` under Prisma — landed as
  `toneGatePassed` / `toneGatePassedAt`) — never a client flag. Guests can pass, receive a server-signed
  gate token, and pay nothing.
- **Guests are never trapped by quota.** 31 defines the 3+3 daily scoring quota and 34 enforces it. The
  gate must succeed within three scored attempts at worst; a fourth attempt converts to a self-check
  fallback (no scoring call, no vendor cost) rather than a dead end. Owner-approved semantics
  (2026-12-14): the gate's 3 scored attempts are its own cap within the daily 3+3 quota; the 4th
  attempt = 0 scorer calls → self-check.
- **Epic 29 owns the 20-item minimal-pair dataset (owner-approved 2026-12-14).** Epic 28's completed
  scope never built it; the only tone-pair rows in the tree are the **6** sandhi reference rows in
  `TonePair` (`apps/backend/prisma/schema.prisma:177-187`, `content/seed/phase2/tone-pairs.json`).
  Story 29-1 landed `content/seed/phase2/tone-gate-drills.json` (`gate-01`…`gate-20`), Prisma
  `ToneGateDrill`, inert with no scoring fields.
- **BM-3 is already locked; the BM-3 doc test is delivered.** BM-3 is at
  `docs/business/business-model.md:147` (LOCKED, owner-approved 2026-12-12), so AC5 reduces to a doc test
  asserting the gate wording matches the locked rule text. Story 29-0 delivered the test
  (`apps/backend/scripts/__tests__/bm3-tone-gate-wording.test.ts`, 6 tests pass, 2026-12-14).

**Status:** In Progress — 29-0/29-1/29-2 completed 2026-12-14 (29-1/29-2 DB-verified on the Neon dev
branch); 29-4 `completed` for its delivered scope (re-sliced 2026-12-15: guard, `TONE_GATE_REQUIRED`
error contract and guest token shipped; the queue-half route-matrix moved to Epics 35/38 and
issuance-on-pass moved to Story 29-3); 29-3/29-5 blocked on 34 → 31 → Q11; 29-6/29-7 planned (M2).
**Close readiness (2026-12-14): NOT CLOSED** — Phase 5 close is blocked on Epic 34 → 31 → Q11; epic
AC1–AC4 and stories 29-3/29-5/29-6/29-7 remain open (carry-forward recorded in
`docs/planning/epics/epic-35.md` / `epic-38.md`); remains `in-progress`.

**Last Update:** December 15, 2026

## Background

**Scope authority and premise corrections (2026-12-14).** The binding text is
[epic-29.md](../../planning/epics/epic-29.md), which carries **MVP-04** and the **BM-3** amendment it
depends on. It was corrected on 2026-12-14 before this pack was written: the scorer is **Epic 31**
(not 36 — 36 is the Writing Practice Surface); the Blocks list is **35 and 38 direct** with 36 and 39
transitive via 35; 30 is post-gate sequencing only (not an authorization dependency) and 37 is not
blocked via 30 — corrected 2026-12-15 (was "30, 35, 38 direct; 37 via 30"); the roadmap's two gated milestones
([epics-25-49.md:70](../../planning/epics-25-49.md)) are now **M1 Gate engine** and **M2 Gate
surface**; AC5 is a doc test against the already-locked BM-3; Epic 29 owns the 20-item minimal-pair
dataset; and the "spine topic gap Tier 1" pointer is superseded by the confirmed component list in
the [design spec](../../issue-implementation/epic-29-shared-pinyin-tone-gate/design-spec.md).

**Measured tree (2026-12-14, after 29-0/29-1/29-2/29-4 landed; refreshed 2026-12-15 after Epic 30).**
`apps/backend/src/modules/` has **17** modules including `tone-gate` and `goal-router` (16 at the 2026-12-14
measurement); `apps/frontend/src/features/` has **16** features including `goal-router` (15 at the
2026-12-14 measurement; no tone-gate feature yet). Prisma `PhaseGate` (`apps/backend/prisma/schema.prisma:273`)
has `toneGatePassed` (`:290`) and `toneGatePassedAt` (`:291`) — line refs refreshed 2026-12-15 after the Epic
30 goal columns shifted them; the shared TS `PhaseGate`
(`packages/shared-types/src/index.ts:55-102`) has the optional additive fields `track?` (`:62`),
`toneGatePassed?` (`:84`), `toneGatePassedAt?` (`:86`). `GATE_THRESHOLDS`
(`apps/backend/src/config/gate-thresholds.ts:31`) holds the six phase-gate constants plus
`TONE_GATE_MIN_CORRECT_PAIRS: 16`. `ROUTE_PATTERNS` declares `toneGateDrills: "/v1/tone-gate/drills"`
(`:36`, GET, public) and `toneGateStatus: "/v1/tone-gate/status"` (`:37`, GET, `OptionalAuthGuard`);
`toneGateAttempts` is not yet declared (29-3 planned); no scoring or study endpoint exists.
`TonePair` holds 6 sandhi rows untouched and the new `ToneGateDrill` holds 20 inert drills
(`content/seed/phase2/tone-gate-drills.json`; manifest entry 20; seed-count gate 26→27). The
`RequireToneGateGuard`, `ToneGateTokenService` and `ToneGatePassRepository` landed in 29-4. Epic 28's
BR records "No tone-gate code exists (Epic 29)" ([epic-28 README](../epic-28-hsk-dataset/README.md)).
DB-dependent checks verified against the Neon dev branch 2026-12-14: `prisma migrate deploy` applied
`20261214121000_add_tone_gate_drill` and `20261214122000_add_tone_gate_passed` (status up to date);
seed exit 0 and second run `0 inserted, 20 unchanged`; direct DB counts `ToneGateDrill` = 20,
`TonePair` = 6, and all 6 existing `PhaseGate` rows read `toneGatePassed = false` /
`toneGatePassedAt = null`; `db:verify:pipeline:phase2` exit 0 (31/31), `tone-gate-seed.test.ts` 1/1
and `foundations-service.test.ts` 4/4 passed; `db:verify:counts` passes every Epic 29 check (sole ❌
is the pre-existing dev `User` count 12 vs expected 2).

**Owner decisions recorded 2026-12-14 (no owner TBDs remain):** threshold
`GATE_THRESHOLDS.TONE_GATE_MIN_CORRECT_PAIRS = 16` (16 of 20 = 80%; pass = `correctPairs >=
threshold`); dataset ownership — Epic 29 owns `content/seed/phase2/tone-gate-drills.json`
(`gate-01`…`gate-20`), model `ToneGateDrill`, inert; guest gate token — HttpOnly cookie
`toneGateToken`, signed `{ scope: "tone_gate", env }`, TTL 24 h (`TONE_GATE_TOKEN_TTL_SECONDS =
86400`), SameSite=Lax, Secure outside dev; route — own route `/learn/tone-gate` (Epic 30 links to it);
`3+3` sub-budget semantics — the gate's 3 scored attempts are its own cap within the daily 3+3 quota,
4th attempt = 0 scorer calls → self-check; APIs — `toneGateDrills = "/v1/tone-gate/drills"` (GET,
public), `toneGateStatus = "/v1/tone-gate/status"` (GET, `OptionalAuthGuard`), `toneGateAttempts =
"/v1/tone-gate/attempts"` (POST, `OptionalAuthGuard` — 29-3, not yet implemented/declared); guard
placement in Epics 35/38 — study-queue routes only (carry-forward recorded in `epic-35.md` /
`epic-38.md`); design-gate resolutions — `ProgressBar` over `Stepper`, shared-component stories only,
no local component registration, `provenance: none`.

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
ASR/scoring module among the 17 backend modules (`tone-gate` exists but holds only the inert drill
read + status/guard pieces from 29-1/29-4), no scoring endpoint in `ROUTE_PATTERNS` (`toneGateDrills`
and `toneGateStatus` are the only gate routes), no quota counter or `AICallLog` model, and no Q11
record. Epic 29 therefore cannot close (and 29-3/29-5 cannot implement) until **34 → 31 → Q11** are
green; under the owner proceed decision (2026-12-14) the non-scorer stories 29-0/29-1/29-2/29-4
landed.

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
gate-specific and inert; Epic 29 owns them (Story 29-1, owner-approved 2026-12-14).

**Why enforcement is two-part.** Registered learners have a learner record (`PhaseGate`), so
`toneGatePassed` is a persisted server-side boolean there. Guests have no persisted learner row — the
request carries no verifiable token (`OptionalAuthGuard` leaves `req.userId` undefined) — so a guest
pass must be server-verifiable without a client boolean: the design is a server-signed HttpOnly gate
token validated by the guard. Neither guest passability nor the narrow lock may be enforced in the
client.

**Why no route exists to lock yet.** The narrow lock targets track-specific study queues. Epic 29 ships
the guard contract + the field; Epics 35/38 apply it (recorded in their `Incoming from Epic 29`
sections, 2026-12-14); Epic 30's goal router depends on 29 as post-gate sequencing, not authorization
— the router is not guarded
([epic-30.md:116-117](../../planning/epics/epic-30.md)) — and Epic 31 owns the recording/pitch-overlay
UI the drill step reuses. Ownership boundaries are recorded in the design spec.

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

7. **Story 29.6: Gate Wizard Surface** _(link to [`story-29-6-wizard-surface.md`](story-29-6-wizard-surface.md))_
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

- **Slice 0 — Story 29.0** (`completed` 2026-12-14): this BR pack, the mirrored implementation docs,
  the design spec, and the BM-3 doc test (Vitest — the repo is Vitest-only).
- **Slice 1 — M1 Gate engine:** 29.1 (`completed` 2026-12-14 — seeded-table count 20 and seed
  idempotency verified on the Neon dev branch), 29.2 (`completed` 2026-12-14 — migration applied and
  existing-row defaults verified on the Neon dev branch), 29.3 (`planned` — blocked on 34 → 31 →
  Q11), 29.4 (`completed` for its delivered scope, re-sliced 2026-12-15 — guard/error contract/token
  landed 2026-12-14; queue half moved to Epics 35/38, issuance-on-pass moved to 29.3), 29.5
  (`planned` — blocked on 34 → 31 → Q11). Under the owner proceed
  decision (2026-12-14) the non-scorer stories landed one commit each; 29.3/29.5 wait for the scorer
  chain.
- **Slice 2 — M2 Gate surface + verification (Stories 29.6–29.7; `planned`, after M1):** the gate
  wizard surface (29.6; shared-component stories only, surface states via RTL integration + a11y;
  `ProgressBar` + step-position text) and the verification artifact (29.7).

Stories build in dependency order: 29.1 → 29.2 → 29.3 → 29.4 → 29.5 → 29.6 → 29.7. Story statuses are
set from the tree: 29-0/29-1/29-2/29-4 `completed` (29-4 re-sliced 2026-12-15 for its delivered
scope; 29-1/29-2 DB-verified on the Neon dev branch); 29-3/29-5/29-6/29-7 `planned`.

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
- [x] AC5 — A doc test asserts the gate's wording matches locked BM-3 at
      `docs/business/business-model.md:147` (BM-3 is already LOCKED, owner-approved 2026-12-12).
      _Verify: Vitest doc test in 29.0/29.7; wording at line 147 is canonical, the change-log rows at
      lines 20 and 258 are not the rule text. Mapped: 29.0, 29.7._ **Verified 2026-12-15:**
      `apps/backend/scripts/__tests__/bm3-tone-gate-wording.test.ts` present (6 tests, 29-0).
- [x] AC6 — The pass threshold is recorded once in `GATE_THRESHOLDS` (`apps/backend/src/config/gate-thresholds.ts`)
      and never hard-coded in service code; the value is the owner's BR-time decision. _Verify: code
      review + constant test. Mapped: 29.2._ **Verified 2026-12-15:**
      `TONE_GATE_MIN_CORRECT_PAIRS: 16` at `apps/backend/src/config/gate-thresholds.ts:31`.
- [x] AC7 — The gate ships the 20-item minimal-pair dataset owned by Epic 29 (Epic 28 never built it),
      separate from the 6 existing sandhi `TonePair` rows. _Verify: seed count assertion. Mapped: 29.1._
      **Verified 2026-12-15:** `content/seed/phase2/tone-gate-drills.json` holds 20 rows (`gate-01`…`gate-20`).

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
  - Implications: token signing/rotation and TTL are required; guest pass is day-scoped, not permanent.
    Owner-approved 2026-12-14: HttpOnly cookie `toneGateToken`, signed `{ scope: "tone_gate", env }`,
    TTL 24 h (`TONE_GATE_TOKEN_TTL_SECONDS = 86400`), SameSite=Lax, Secure outside dev.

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
  reuses Epic 31's recording/pitch-overlay UI via a provider slot (C1)**.
  - Rationale: 31 is a hard dependency anyway; no component is invented; the designer composes only
    registry components. Spine-react 0.10.0 ships `Stepper` (not re-exported through
    `apps/frontend/src/shared/components/index.tsx`) and does **not** ship `AudioTransport`, `Waveform`
    or `ToneContour`; local `ToneContourCard`, `TonePairDrills` and `BlueprintStepper` exist under
    `apps/frontend/src/features/foundations/components/` but are not in `.github/component-registry.json`.
  - Alternatives considered: C2 (promote `AudioTransport`/`Waveform`/`ToneContour` to spine first —
    external package change, out of scope), C3 (build local recording/contour components — invents
    components and duplicates 31's UI).
  - Implications: the design gate (owner-approved 2026-12-14) resolves the open design questions —
    `ProgressBar` + step-position text (`PageHeader` eyebrow "Step N of 4" + live region) instead of
    spine `Stepper`; no spine `Stepper` re-export; shared-component stories only (no page/feature
    story; surface states via RTL integration + a11y); no local component registration; 14 registry
    components; Epic 31's recording/pitch-overlay UI via a provider slot; `provenance: none`. Full
    composition is in the [design spec](../../issue-implementation/epic-29-shared-pinyin-tone-gate/design-spec.md).

- Decision: **The 20-item minimal-pair dataset is Epic 29's (Story 29.1), inert reference data**.
  - Rationale: Epic 28's completed scope never built it and the only tone pairs in the tree are 6 sandhi
    reference rows; the gate needs exactly 20 minimal pairs.
  - Alternatives considered: extend Epic 28 (reopens a completed dataset epic for gate-specific content),
    derive drill items from the 6 sandhi `TonePair` rows (insufficient count and wrong purpose).
  - Implications: owner sign-off recorded 2026-12-14 — Epic 29 owns `content/seed/phase2/tone-gate-drills.json`
    (`gate-01`…`gate-20`), model `ToneGateDrill`, inert (no scoring fields); landed in Story 29-1.

- Decision: **Owner decisions recorded 2026-12-14 (no TBD values remain)**.
  - Threshold: `GATE_THRESHOLDS.TONE_GATE_MIN_CORRECT_PAIRS = 16` (16 of 20 = 80%); pass =
    `correctPairs >= threshold`.
  - `3+3` sub-budget semantics: the gate's 3 scored attempts are its own cap within the daily 3+3 quota;
    4th attempt = 0 scorer calls → self-check.
  - Guest gate token: HttpOnly cookie `toneGateToken`, signed `{ scope: "tone_gate", env }`, TTL 24 h
    (`TONE_GATE_TOKEN_TTL_SECONDS = 86400`), SameSite=Lax, Secure outside dev.
  - Route: own route `/learn/tone-gate`; Epic 30 links to it.
  - Dataset ownership: Epic 29 owns `content/seed/phase2/tone-gate-drills.json` (`gate-01`…`gate-20`),
    model `ToneGateDrill`, inert.
  - Guard placement in Epics 35/38: study-queue routes only (carry-forward in `epic-35.md` /
    `epic-38.md` `Incoming from Epic 29`, 2026-12-14).
  - Design gate: `ProgressBar` + step-position text over spine `Stepper`; shared-component stories only
    (no page/feature story; surface states via RTL integration + a11y); no local component registration;
    `provenance: none`; Epic 31 recording/pitch-overlay UI via a provider slot.
  - APIs: `toneGateDrills = "/v1/tone-gate/drills"` (GET, public); `toneGateStatus =
"/v1/tone-gate/status"` (GET, `OptionalAuthGuard`); `toneGateAttempts = "/v1/tone-gate/attempts"`
    (POST, `OptionalAuthGuard` — Story 29-3, not yet implemented/declared).

## Implementation Plan

1. Slice 0 — land this BR pack, the mirrored implementation docs, the design spec and the BM-3 doc test
   (Story 29.0). **Completed 2026-12-14** (`11877874`).
2. Wait for Epic 34 (quota counters / `AICallLog`) → Epic 31 (tone-pair scorer) → Q11 validation pass to
   be green for 29-3/29-5. **Owner proceed decision 2026-12-14** authorised the non-scorer stories
   29-0/29-1/29-2/29-4 now; the gate still stands for 29-3/29-5.
3. M1 — 20-item minimal-pair dataset (29.1). **Landed 2026-12-14** (`b08577f4`, fix `684b9b8a`) —
   status `completed` (seeded-table count 20 and seed idempotency DB-verified on the Neon dev branch
   2026-12-14).
4. M1 — `toneGatePassed` / `toneGatePassedAt` migration + `GATE_THRESHOLDS` tone-gate constant + shared
   `PhaseGate` type alignment (29.2). **Landed 2026-12-14** (`a5d1cbcf`) — status `completed`
   (migration applied and existing-row defaults verified on the Neon dev branch 2026-12-14).
5. M1 — scoring orchestrator over 31's tone-pair seam, no fallback scoring path, guidance names failing
   pairs (29.3). **Planned — blocked on 34 → 31 → Q11.**
6. M1 — `RequireToneGateGuard` + `TONE_GATE_REQUIRED` error contract + guest signed gate token; contract
   for Epics 35/38 to apply the guard to study queues only (29.4). **Landed 2026-12-14** (`b771b3b4`,
   fix `5d84b4a8`) — status `completed` for its delivered scope (re-sliced 2026-12-15: queue-half
   route-matrix moved to Epics 35/38; issuance-on-pass moved to Story 29-3, still blocked on 34 → 31 → Q11).
7. M1 — guest attempt budget: ≤3 scored attempts inside 3+3; 4th attempt → self-check fallback (29.5).
   **Planned — blocked on 34 → 31 → Q11.**
8. M2 — gate wizard surface (`wizard`/focus; route `/learn/tone-gate`; shared-component stories only,
   surface states via RTL integration + a11y; `ProgressBar` + step-position text; 14 registry
   components) with reference steps, 20 drills, guidance and self-check states; page-inventory entry
   when the route lands (29.6). **Planned (M2).**
9. M2 — verification artifact: gate-open/closed matrix, guest quota evidence, BM-3 doc assertion,
   no-fallback test evidence (29.7). **Planned (M2).**

## Risks & mitigations

- Risk: **implementing before the scorer exists** produces a gate that measures nothing — Severity: High
  - Mitigation: the dependency verdict is WAIT for the scorer (29-3/29-5); only the non-scorer stories
    29-0/29-1/29-2/29-4 landed under the owner proceed decision (2026-12-14); no orchestrator, stub or
    fallback scoring path exists; AC2 asserts the absence of a fallback scoring path.
  - Rollback: if a stub ever lands, revert it — BM-3 forbids shipping it.

- Risk: **AC1's queue half cannot close inside Epic 29** because no track-specific study-queue route
  exists yet (Epics 35/38) — Severity: High
  - Mitigation: 29.4 ships the guard + error contract; the AC records the cross-epic contract and the
    queue-half verification lands with the first queue route; the carry-forward is recorded in the
    receiving epics' own files (`docs/planning/epics/epic-35.md` and `epic-38.md`, `Incoming from
Epic 29`, 2026-12-14).
  - Rollback: none needed — guard is additive and only bites when applied by 35/38.

- Risk: **guest gate token security** (forgery, replay, over-long lifetime) — Severity: High
  - Mitigation: server-signed, HttpOnly, short-TTL token validated by the guard; no client boolean
    accepted. Owner-approved 2026-12-14: HttpOnly `toneGateToken`, signed `{ scope: "tone_gate", env }`,
    TTL 24 h (`TONE_GATE_TOKEN_TTL_SECONDS = 86400`), SameSite=Lax, Secure outside dev; landed in 29-4.
  - Rollback: invalidate by rotating the signing secret — every guest re-takes the gate; registered
    learners are unaffected.

- Risk: **threshold value undefined** or hard-coded — Severity: Medium
  - Mitigation: `GATE_THRESHOLDS` is the single home; owner set `TONE_GATE_MIN_CORRECT_PAIRS = 16`
    (16 of 20 = 80%; pass = `correctPairs >= threshold`) on 2026-12-14 — landed in 29-2; code review
    rejects magic numbers in service code.
  - Rollback: change the constant in one place; the stored `toneGatePassed` is not retroactively
    re-judged without an explicit decision.

- Risk: **3+3 sub-budget semantics ambiguous** — Severity: Medium
  - Mitigation: owner-confirmed 2026-12-14 — the gate's 3 scored attempts are its own cap within the
    daily 3+3 quota; the 4th attempt = 0 scorer calls → self-check. 29.5 consumes 34's quota API rather
    than owning counters.
  - Rollback: adjust the consumption contract in 29.5; no quota code is owned by 29.

- Risk: **wizard ownership overlap with Epic 30 and Epic 31** — Severity: Medium
  - Mitigation: design spec fixes the boundary (29 = gate surface; 30 = goal router; 31 =
    recording/pitch-overlay UI); route owner-approved 2026-12-14: `/learn/tone-gate` (own route; Epic 30
    links to it).
  - Rollback: if the gate becomes a step inside 30's wizard, the surface moves without changing the
    field, guard or orchestrator.

- Risk: **shared `PhaseGate` type drift** (Prisma has `track`, the shared TS type does not; neither has
  `toneGatePassed`) — Severity: Medium
  - Mitigation: closed by 29-2 — optional additive `track?`, `toneGatePassed?`, `toneGatePassedAt?`
    on `packages/shared-types/src/index.ts:55-102`; `isPhaseGate` unchanged.
  - Rollback: additive type change only; no consumer breaks on added fields.

- Risk: **no 20-item dataset, and dataset ownership unsigned** — Severity: Medium
  - Mitigation: owner-approved 2026-12-14 — 29-1 landed `content/seed/phase2/tone-gate-drills.json`
    (`gate-01`…`gate-20`), Prisma `ToneGateDrill` (inert), manifest entry 20; the 6 sandhi `TonePair`
    rows are untouched.
  - Rollback: dataset file and seed entry are additive and removable without schema change if the seed
    model stays reference-only.

- Risk: **spine component gap** (`AudioTransport`, `Waveform`, `ToneContour` absent from spine-react
  0.10.0; `Stepper` not re-exported via the shared barrel; local foundations components unregistered) —
  Severity: Low
  - Mitigation: design gate (owner-approved 2026-12-14) — `ProgressBar` + step-position text (no spine
    `Stepper`), shared-component stories only, no local component registration, 14 registry components;
    the drill step reuses 31's UI via a provider slot; spine changes are out of scope.
  - Rollback: none needed — nothing in 29 depends on a spine release.

## Implementation notes

- Conventions: follow [backend conventions](../../guides/conventions/backend.md) and
  [SOLID principles](../../knowledge-base/practices/solid-principles.md); frontend work follows the
  [design spec](../../issue-implementation/epic-29-shared-pinyin-tone-gate/design-spec.md) and
  [page archetypes](../../guides/design/page-archetypes.md).
- **No invented endpoints.** `ROUTE_PATTERNS` (`packages/shared-constants/src/index.js`) now declares
  `toneGateDrills: "/v1/tone-gate/drills"` (`:36`, GET, public) and `toneGateStatus =
"/v1/tone-gate/status"` (`:37`, GET, `OptionalAuthGuard`), both implemented in
  `apps/backend/src/modules/tone-gate/`. `toneGateAttempts = "/v1/tone-gate/attempts"` (POST,
  `OptionalAuthGuard`) is the owner-approved decision for 29-3 but is **not yet declared in
  `ROUTE_PATTERNS`** or implemented; no scoring or study endpoint exists. No backend module is named
  unless a folder exists under `apps/backend/src/modules/` (17 modules including `tone-gate` and
  `goal-router` — refreshed 2026-12-15; 16 at the 2026-12-14 verification).
- **Data source.** `TonePair` is Postgres, read by `FoundationsService.getPinyinTonesPool` through
  Prisma and served by `GET /v1/foundations/data/pinyin-tones` (route key `foundationsPinyinTones`).
  The gate's 20-drill dataset is `content/seed/phase2/tone-gate-drills.json` (20 rows,
  `gate-01`…`gate-20`), seeded into Postgres `ToneGateDrill` and read via Prisma by
  `ToneGateRepository.findAllDrills` (route key `toneGateDrills`).
- **Enforcement.** Server-side only: `toneGatePassed` on `PhaseGate` for registered learners and the
  signed guest token for guests. `RequireToneGateGuard` (with `TONE_GATE_REQUIRED`) landed in 29-4;
  Epics 35/38 mount it on study-queue routes only. No client flag may grant the pass. Browsing,
  reading, freeform practice and gate retry stay open.
- **Status honesty.** 29-0, 29-1, 29-2 and 29-4 are `completed` (29-4 re-sliced 2026-12-15 for its
  delivered scope: the guard, `TONE_GATE_REQUIRED` error contract and guest token landed 2026-12-14;
  the queue-half route-matrix verification moved to Epics 35/38 and guest-token issuance-on-pass moved
  to Story 29-3, both recorded as receiving obligations); 29-3/29-5 stay `planned` until
  `34 → 31 → Q11` are green. Epic 29 remains `in-progress` and NOT CLOSED.
- **Tooling.** Tests are Vitest (the repo is Vitest-only); the BM-3 doc test uses the same runner.
- **Template.** This BR follows [`docs/templates/epic-business-requirements-template.md`](../../templates/epic-business-requirements-template.md).

> **Scope reconciliation (recorded 2026-12-15, owner-approved fix pass).** Epic 29 stays `in-progress` and NOT CLOSED; dated history is preserved.
>
> - **29-2 AC4 re-sliced:** the delivered part ("never set from a client request body; no client write") stays in Story 29-2 (`completed`); the orchestrator-writes-it clause moved to Story 29-3 ACs.
> - **29-4 re-sliced and completed for its delivered scope (verified in code 2026-12-15):** `RequireToneGateGuard` + `TONE_GATE_REQUIRED` + guest gate token signing/validation shipped (`apps/backend/src/nest/guards/require-tone-gate.guard.ts`, `guards.module.ts:29-30`; mounted on no production route yet); AC2 queue-half route-matrix → Epics 35/38 first study-queue stories; AC3 issuance-on-pass → Story 29-3 ACs.
> - **29-6 ACs added** for the moved Epic 30 Story 30.7 clauses (gate/router links, router-side edit noted, no guard) and the Epic 31 registered recording/pitch-overlay component obligation; 29-6 stays `planned`/blocked.
> - **29-3 ACs added** for the moved clauses (sole server-side writer of `toneGatePassed`; guest-token issuance-on-pass) — still blocked on 31/34/Q11.
> - **`Blocks:` corrected** in `docs/planning/epics/epic-29.md` (35/38 direct; 30 is post-gate sequencing only). **Epic AC5–AC7 ticked** with delivered evidence (2026-12-15).
