---
purpose: "Path-switch bridge — carryover summary and the four-tier gap queue, unidirectional in v1. Carries MVP-13."
status: ratified
last-verified: 2026-12-16
type: planning
---

# Epic 41 — Path-Switch Bridge _(Sprint 6-7, Differentiator)_

**Goal:** a Fast Casual learner becomes a Standard HSK learner without losing a word they already speak.
Credit is transferred from four-dimensional state, not re-earned, and the missing work is sequenced so it
is a queue rather than a wall.

**Carries:** MVP-13. **Unidirectional in v1** (Fast Casual → Standard HSK); the reverse is the post-v1 reverse bridge (EXP-02).

**Boundary — IN:**

- **Carryover summary** — an explicit count of what transferred, shown before the new dashboard loads:
  spoken words credited as audio-and-meaning mastered, recognition credit from the pivot, and the exact
  residual by tier. **Mastery is Epic 35's predicate (moved from Epic 39, recorded 2026-12-16):** the
  carried-over count and the gap queue read `isMastered` / `getStudiedSet` from
  `packages/shared-constants` — no Epic 41-local mastered rule (S-11, recorded 2026-12-16).
- **Four-tier gap queue, in the technical spec's order:** recognition of HSK 1-2 characters the learner
  cannot read → the HSK 1-2 handwriting subset → grammar on already-known words → unseen HSK vocabulary.
  This is the order the recognition-before-handwriting lock assumes.
- **Recognition-before-handwriting lock:** a subset character's writing item stays locked until its
  recognition reaches a passing state, so a 300-word speaker is never handed 300 writing cards. A
  bridge request for a locked tier returns **`BRIDGE_TIER_LOCKED`** (API error contract, F-08,
  recorded 2026-12-16). **UI-FIX-06:** the Tier 2 lock renders as the badge **"Unlocks after Tier 1
  Recognition"** (no generic lock icon); the daily bridge cap carries a **Daily Bridge Cap** tooltip
  (definition source: Stage 3 usability audit, hub archive
  `_archive/pinyinpal-vision/research/Stage 3 UX_UI Design_ Usability Testing & Heuristic Audit Report (v1 MVP).docx`).
- **Daily bridge cap:** new bridge items are metered into daily sessions alongside existing spoken
  reviews rather than dumped.
- **Persistence (F-08, recorded 2026-12-16):** two committed entities carry the bridge —
  **`BridgeQueueItem`** (per-learner queued bridge item + its tier) and **`PathTransitionEvent`** (the
  append-only transition record: carryover counts, tier, timestamp, `track` before/after). Both ride
  this epic's migration; 47's switch instrument reads them.
- **Idempotency (F-08, recorded 2026-12-16):** the bridge / switch POST is idempotent — a retried
  request with the same idempotency key returns the existing transition and writes no second
  `PathTransitionEvent`, no duplicate `BridgeQueueItem` rows and no second credit run.
- **Beginner audio suppression (PS-02, F-08, recorded 2026-12-16):** a carried-over item marked
  audio-and-meaning mastered is excluded from beginner Pinyin and isolated audio-intro drills in the
  Standard track (same rule as Epic 35).
- **Partial mastery preserves intervals:** in-progress SRS timestamps carry across the switch rather than
  resetting to day one.
- **Spoken retention maintenance:** carried-over words stay in low-frequency review so oral speed does
  not decay while literacy catches up.
- **Degradation path:** if a learner's state cannot be reconciled, the bridge falls back to explicit
  manual level placement — the pack's PoC-3 fallback — rather than pretending.

**Boundary — NON-GOALS (OUT):** bidirectional switching; phrase-level or chunk-level matching; an exam
readiness score; analytics dashboards. **Q6 ruling (owner-approved 2026-12-15, recorded 2026-12-16 — S-12):**
a goal-profile edit (a router re-run) that writes `track` is a **record-level change only** — it writes
`track` and the goal profile with **no reverse credit**, no state rewrite and no history backfill.
Credit flows only through this epic's one-way bridge (Fast Casual → Standard HSK); a Standard →
Fast Casual goal-profile edit receives no credit reconciliation in v1 (the reverse bridge is post-v1
EXP-02).

**Rough AC (11):**

1. A simulated Month-4 profile with 300 mastered spoken words switches with **zero duplicate** lexical
   rows and **100%** of `audio_spoken` retained.
2. The carryover summary's counts equal the state they were computed from (property test against a
   generated learner).
3. No writing item appears before its character's recognition passes — asserted on a queue built from a
   zero-recognition profile.
4. The daily cap holds across a simulated week; the queue never exceeds the cap on day one.
5. Existing SRS intervals survive the switch unchanged (timestamp equality test).
6. The unreconcilable path lands on manual placement and says so in the UI, rather than failing silently.
7. **UI-FIX-06 (recorded 2026-12-16):** Tier 2 rows show the "Unlocks after Tier 1 Recognition" badge
   (no generic lock) and the daily bridge cap carries the Daily Bridge Cap tooltip (UI test).
8. **`BRIDGE_TIER_LOCKED`:** a bridge request for a Tier 2 item whose recognition is not yet passing
   returns `BRIDGE_TIER_LOCKED` (API contract test; F-08).
9. **Persistence:** the switch writes `BridgeQueueItem` rows and one `PathTransitionEvent`; the
   simulated Month-4 profile asserts the rows and the zero-duplicate carryover (F-08).
10. **Idempotency:** a retried bridge / switch POST with the same idempotency key returns the existing
    transition and writes no second `PathTransitionEvent` and no duplicate `BridgeQueueItem` rows
    (F-08).
11. **PS-02:** a mastered-audio carried-over word is excluded from beginner Pinyin and isolated
    audio-intro drills (F-08).

**UI scope:** `UI: reports archetype for the carryover summary; list archetype for the gap queue.` The
transition flow follows the wizard archetype; the queue rows reuse the existing list surface.
_(Premise corrected 2026-12-15, re-measured 2026-12-16: `@coji831/spine-react` 0.10.0 does export
`Stepper`, and it is imported directly since the barrel stopped re-exporting spine — but the wizard
archetype composes `Progress` + step-position text (`docs/guides/design/page-archetypes.md` §13), and
Epic 30's wizard at `/learn/goal-router` is the shipped precedent. The transition flow uses `Progress` +
step-position text; no new component is needed. Scope unchanged.)_

**Dependencies:** needs 27 (four dimensions — the hard gate), 30 (`track`, goal state), 35, 36 (the writing tier), 39 and 40. **Blocks:** 47 (its `Dependencies` line lists 41); 48 is the release gate. _(Blocks line added 2026-12-16; dependency line updated 2026-12-15: 30 added.)_

**Close criteria:** story docs + impls; Tier 1 + Tier 2; verification artifact with the zero-duplicate
evidence, the lock evidence and the degradation-path test.

## Incoming from Epic 30 (recorded 2026-12-15)

- **Track and goal state are in the tree.** `PhaseGate.track` (nullable) plus the five goal-router
  columns (`weeklyStudyHours`, `syllabusPreference`, `goalObjective`, `goalHorizon`,
  `handwritingTolerance`; `apps/backend/prisma/schema.prisma:279,282-286`, migration
  `20261215120000_add_goal_router_fields`, applied to the Neon dev branch 2026-12-15) are written only
  through `LearnerTrackService.setTrack(userId, track, TRACK_SOURCES.GOAL_ROUTER, goalProfile)`
  (append-only `LearnerTrackHistory` with `source = "goal_router"`). `GET /v1/progression/phase-gate`
  returns the full row (documented via the `PhaseGate` OpenAPI schema).
- **Re-run direction (owner decision Q6, approved 2026-12-15).** The goal router re-run is allowed
  either way at record level; Fast Casual → Standard routes through this epic's bridge when
  available; the reverse bridge remains post-v1 EXP-02.
- **Stale UI premise — spine `Stepper` (resolved 2026-12-16).** This epic's original UI scope said
  "Needs spine's `Stepper` for the transition flow". `@coji831/spine-react` 0.10.0 does export `Stepper`
  (re-measured 2026-12-16 against the package's export list; spine is imported directly since the barrel
  stopped re-exporting it, so the old registry/barrel criterion no longer applies). The answer is already
  the wizard archetype: `Progress` + step-position text (`docs/guides/design/page-archetypes.md` §13),
  the precedent Epic 30's wizard at `/learn/goal-router` shipped. The transition flow follows it; no `Stepper`
  and no new component. _(Body UI scope annotated with the same correction.)_
- **Cross-reference gap — closed 2026-12-15.** The `Dependencies` line now lists 30 (updated
  2026-12-15 from `needs 27 (four dimensions — the hard gate), 35, 36 (the writing tier), 39 and 40`);
  this section remains the incoming record.

---

Back to the index: [Epic Plan 25-49](../epics-25-49.md)
