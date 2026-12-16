---
purpose: "Standard HSK loop — weighted queue composition over the existing review and quiz lanes, with the 80/20 recognition-vs-writing split. Carries MVP-05 and MVP-06."
status: ratified
last-verified: 2026-12-16
type: planning
---

# Epic 35 — Standard HSK Loop _(Sprint 3-5, Core Loop)_

> **Measured premise corrected 2026-12-14 — the "70 → 148" grammar figures are withdrawn.** The boundary
> bullet below ("Grammar in sequence: 70 → 148 HSK 1-2 structures") and AC4 ("a learner cannot be given a
> 148-level pattern before a 70-level one") were inherited from the pre-rescope plan and never had a source
> in this tree. Measured on 2026-12-14 against `content/seed/phase2/grammar-patterns.json`: **21
> `GrammarPattern` rows** — L1 8 · L2 8 · L3 2 · L4 3 — every one HSK-tagged. `70` has no source anywhere in
> the repository; `148` appeared only in epic text (here and in Epic 28). **Epic 28's decision D3 (owner,
> 2026-12-14) withdrew the 148 from that epic** and records it as `deferred`; the owner assigned the
> remaining ~127 patterns to this epic on 2026-12-14 (see `## Incoming from Epic 28` below), so this
> epic's BR carries the authoring story.
>
> Consequence for this epic: AC4's 70 and 148 are placeholders — read AC4 as an ordering property over the
> rows that exist (no level-2 pattern before a level-1 one), not as a 70/148 threshold. AC4 keeps its number,
> no other AC changes, and the body below stands as the original plan.

**Goal:** the Standard track's daily study is the existing review and quiz lanes, composed differently.
This epic makes `track = standard_hsk` select the balanced four-skill mix, splits recognition from writing
80/20, and adds no new page.

**Carries:** MVP-05, MVP-06. **Implements BM-4** for the Standard track: the balanced four-skill shape.

**Boundary — IN:**

- **Mastery seam contract (first story, closure clause 3 — moved from Epic 39 to Epic 35, recorded
  2026-12-16):** `isMastered` and `getStudiedSet` in `packages/shared-constants` — the single mastery
  predicate and studied-set query. **`isMastered` predicate (locked 2026-12-15):** `audio_spoken`
  mastered means stability ≥ 21 days and ≥ 3 successful productions across ≥ 2 sessions. Epics 39, 40,
  41, 42 and 44 import it; no epic redeclares a local mastered rule.
- **Composition rule, not a new screen.** Weighting is enforced by what the queue composer admits:
  40-50% listening and speaking, 40-45% reading and recognition, 10-15% writing. The pack's S-04 "Home &
  Daily Queue" is deliberately not built; the dashboard rail is the surface.
- **Recognition queue** covers 100% of HSK 1-2 words through `digital_recognition`; **writing queue** is
  filtered strictly by `is_hsk_handwriting_subset`, never a non-subset character.
- **Grammar in sequence:** 70 → 148 HSK 1-2 structures, weighted alongside reading once the learner is
  past the foundation block; Pinyin removed from default textbook dialogues at that point.
- **Speaking surfaces into the loop** — formulaic chunk frames appear alongside new vocabulary, and the
  weekly speaking target from 37 is visible from here rather than discovered later.
- **Review wiring repair** (carried from the retired Epic 28-M1): quiz-failure → review through
  `failedItemType`/`failedItemId` on the answer row and a `quiz_failure` rating source, plus item-type
  unification across the four names currently in use (`char`, `char-radical`, `character`,
  `character-radical`). Two of four review queues are empty today because of that fracture, so this is a
  defect repair, not a refinement.
- **Interleaved mixed-type sessions** for confusable-similar categories only — the interleaving
  meta-analysis cautions against it for words generally.
- **Q8 comprehension** (carried from the retired Epic 28-M2): at least one typed answer, and the P3→4
  gate made reachable — L8 keeps P1 90/10 as the readiness signal, and Q8 is what makes the gate's far
  side reachable at all.
- **Anti-passive-grind guard:** the composer refuses a queue that is 100% recognition when speaking and
  reading blocks are available, so an all-flashcard day is not reachable by accident.
- **Beginner audio suppression (PS-02, F-08, recorded 2026-12-16):** any HSK 1–2 item marked
  audio-and-meaning mastered (`audio_spoken` mastered via this epic's `isMastered`) is excluded from
  beginner Pinyin and isolated audio-intro drills; the suppression is server-side in the composer.

**Boundary — NON-GOALS (OUT):** the writing canvas (36); the speaking timer and prompts (37); mock exams
(46); FSRS-weighted ordering (45); any change to the 9 existing quiz formats. _(Corrected 2026-12-16:
"mock exams (37)" → 46 and "FSRS-weighted ordering (34)" → 45 — old-numbering residue; new 37 is the
Speaking Guardrail and new 34 is the AI Gateway.)_

**Rough AC (13):**

1. For `standard_hsk`, the composed queue's blocks fall inside the three bands across a simulated week
   (property test over generated learner states).
2. No non-subset character can enter the writing queue — a seeded non-subset character is rejected.
3. Recognition coverage: every HSK 1-2 word is reachable through `digital_recognition`.
4. Grammar patterns appear in level order, and a learner cannot be given a 148-level pattern before a
   70-level one.
5. A queue request that would yield 100% recognition is re-balanced rather than served.
6. `track = fast_casual` produces none of these blocks — the composer is closed over the two tracks.
7. A failed quiz answer creates a review item carrying `failedItemType` and `failedItemId`, and all four
   review item types yield non-empty sessions (integration test) — the two empty queues are gone.
8. Q8 renders with at least one typed answer, and a learner can pass P3 comprehension and reach P4.
9. **UI-FIX-02 / UI-FIX-08 (recorded 2026-12-16):** the Standard HSK review surfaces carry the
   writing-subset copy "Official HSK 1–2 Writing Subset: 100 chars (80% of study focuses on
   recognition)" (definition source: Stage 3 usability audit, hub archive
   `_archive/pinyinpal-vision/research/Stage 3 UX_UI Design_ Usability Testing & Heuristic Audit Report (v1 MVP).docx`),
   and the dead "Switch to Immersion" link is removed or badged "Mid-Size Roadmap" so v1 has no dead
   link.
10. **PS-02 beginner audio suppression (F-08, recorded 2026-12-16):** any HSK 1–2 item marked
    audio-and-meaning mastered (`audio_spoken` mastered via this epic's `isMastered`) is excluded from
    beginner Pinyin and isolated audio-intro drills — asserted on a queue built from a mastered
    profile.
11. **148-grammar target (F-11, recorded 2026-12-16):** ≥ 148 HSK 1–2 grammar patterns are authored
    and queryable by level; if not reached, the gap is deferred to EXP-01 with the measured shortfall
    recorded (Epic 28 decision D3) — never left as an unowned promise.
12. **Latency and the research note (F-12, recorded 2026-12-16):** a learner retrieval turn returns
    in **< 300 ms** for formulaic chunks (CR spec §2.2); the 60–80 h deliberate spoken-output figure
    for HSK 3–4 is recorded as a research note, not a v1 gate.
13. **Seam contract (closure clause 3, recorded 2026-12-16):** `isMastered` and `getStudiedSet` are
    exported from `packages/shared-constants` with the locked `audio_spoken` predicate (stability ≥ 21
    days, ≥ 3 successful productions across ≥ 2 sessions); a contract test pins the predicate, and
    Epics 39/40/41/42/44 import the shared exports rather than declaring local copies.

**UI scope:** `UI: dashboard daily-plan strip (existing overview archetype) + the two existing session
routes. No new page archetype.`

**Dependencies:** needs 27 (dimensions, `track`), 28 (dataset), 29 (the shipped gate guard that opens the queue), 30 (`track`, goal state) and 31 (the gate's orchestrator and wizard — the moved 29-3/29-5/29-6; the gate must be passable before the queue opens). **Blocks:** the epics whose dependency lines declare this epic — 36, 37, 38 (the real `fast_casual` adapter against the `LoopPreview` contract — edge 35 → 38 only, S-01), 39, 41, 42, 47 and 49, plus 48 (release gate); 40 follows transitively via 39. _(Rewritten 2026-12-16: 31 added (29 → 31 re-slice); 38 added (it lists 35 after the S-01 ownership split — 35 owns the contract, 38 the adapter); the mastery seam contract moved here from Epic 39 (recorded 2026-12-16, closure clause 3 — 35 closes before 39); the 2026-12-15 line stood before this.)_

**Close criteria:** story docs + impls; Tier 1 + Tier 2; verification artifact with the band property test,
the non-subset rejection evidence and the mastery-seam contract test.

## Incoming from Epic 27 (recorded 2026-12-13)

- Compose from `SKILL_DIMENSIONS` (`audio_spoken`, `digital_recognition`, `handwriting`, `grammar_usage`),
  `PhaseGate.track`, `Word.casualSpokenRank` and `Character.isHskHandwritingSubset` / `Word.isFoundationalAnchor`.
- `CharacterProgress` now has exactly one writer (the recognition dimension), so the P3→4 gate can finally pass;
  its thresholds are unchanged and their calibration is this epic's (BR-time calibration; the A28 citation
  was old-numbering residue — current A28 is the two-preconditions amendment in `## Amendments in force
(BR)` below, corrected 2026-12-16).
- `word` is deliberately absent from `getReviewItems`' SRS prefetch because its map key ignores the dimension;
  adding it needs a dimension-aware key.

## Incoming from Epic 28 (recorded 2026-12-14)

- The ~127 HSK 1–2 grammar patterns are authored here, not in Epic 28. The measured baseline is **21 rows**
  (L1 8 · L2 8 · L3 2 · L4 3) in `content/seed/phase2/grammar-patterns.json`, with the validator
  `scripts/validate-grammar-content.ts`; reaching the 148 target means authoring ~127 new patterns, and this
  epic's BR carries the authoring story.
- The 148 target stays `deferred` in Epic 28 pending this epic's BR; the dated measured-premise block above
  already withdrew the figure from Epic 28 (decision D3).
- **Measured spoken frequency replacing the `frequencyRank` order (recorded 2026-12-15).** Epic 28's
  deferral register (`docs/business-requirements/epic-28-hsk-dataset/README.md`) names Epics 35 and 38
  as receivers for replacing the derived `casualSpokenRank`/`isFoundationalAnchor` ordering
  (`word-tags.json` `derivedFrom`) with measured spoken frequency. Recorded here as a receiving
  obligation; the composer consumes the derived order until a measured source exists.

## Incoming from Epic 29 (recorded 2026-12-14)

- Epic 29 owns `RequireToneGateGuard`, the `TONE_GATE_REQUIRED` error contract and the tone-gate
  study-queue contract (Story 29.4). Per BM-3 (`docs/business/business-model.md:147`), the shared
  Pinyin & tone gate must be passed before track-specific study queues open, so this epic's
  track-specific study-queue routes apply `RequireToneGateGuard`; browsing, reading, freeform practice
  and gate retry stay open.
- Guard contract: a registered learner is checked against `PhaseGate.toneGatePassed`; a guest presents
  a server-signed, HttpOnly gate token; a deny returns `TONE_GATE_REQUIRED`. The guard is **already in
  the tree** (Story 29-4, landed 2026-12-14 in `b771b3b4`, fixes `5d84b4a8`): `RequireToneGateGuard`,
  `TONE_GATE_REQUIRED` error contract, `ToneGateTokenService` and `ToneGatePassRepository`; this epic
  adopts it and does not build it. Stories 29-3 (scoring orchestrator) and 29-5 (guest attempt
  budget) moved to Epic 31 on 2026-12-16 and are 31's to build; this epic neither waits on them nor on the
  Q11 record (the guard ships, the gate-pass state is a fixture in 35's tests).
- Epic 29's queue-half route-matrix check (Story 29-4 AC2) closes with this epic's first study-queue
  route.
- **Receiving obligation (recorded 2026-12-15):** Story 29-4 was re-sliced and completed for its
  delivered scope; its AC2 queue-half route-matrix verification moved here. Epic 35's first
  study-queue story must add the route-matrix queue-half test proving `RequireToneGateGuard` denies
  an unpassed learner on the track-specific study-queue route and returns `TONE_GATE_REQUIRED`.

## Incoming from Epic 30 (recorded 2026-12-15)

- **Track and goal state are in the tree.** `PhaseGate.track` (nullable) plus the five goal-router
  columns (`weeklyStudyHours`, `syllabusPreference`, `goalObjective`, `goalHorizon`,
  `handwritingTolerance`; `apps/backend/prisma/schema.prisma:279,282-286`, migration
  `20261215120000_add_goal_router_fields`, applied to the Neon dev branch 2026-12-15) are written only
  through `LearnerTrackService.setTrack(userId, track, TRACK_SOURCES.GOAL_ROUTER, goalProfile)` (one
  `prisma.$transaction`; append-only `LearnerTrackHistory` with `source = "goal_router"`).
  `GET /v1/progression/phase-gate` returns the full row (documented via the `PhaseGate` OpenAPI
  schema). `LEARNING_TRACKS` (`fast_casual`, `standard_hsk`) is in
  `packages/shared-constants/src/learning-tracks.js`.
- **Read `track`; do not write it.** The goal router commits through
  `POST /v1/goal-router/decisions` (`ROUTE_PATTERNS.goalRouterDecisions`, `RequireAuthGuard`); the
  decision matrix is `decideGoal` in `packages/shared-constants/src/goal-router.js`.
- **Scope moved from Epic 30 (2026-12-15).** Story 30.6 (preview-both-loops provider seam and real
  sample) was moved here when Epic 30 closed its M1 scope (Story 30.6 is `deferred` in the Epic 30
  pack). Epic 35 owns: the `LoopPreview` provider contract; the read-only proposed
  `GET /v1/goal-router/preview` endpoint and its `ROUTE_PATTERNS` / OpenAPI wiring; the
  `standard_hsk` provider; and the goal-router preview step consuming real providers (replacing the
  M1 `useLoopPreviews` null seam). Epic 38 owns the `fast_casual` provider against the same
  contract. Story 30.6 AC summary carried here: (1) a real sample of both loops rendered from the
  providers; (2) a null provider renders the honest `EmptyState`, never a fabricated sample;
  (3) preview-does-not-commit with real providers (preview → `PhaseGate.track` unchanged / no
  `LearnerTrackHistory` row; RTL no decision POST, no storage write; commit → one POST and one
  `goal_router` history row); (4) AC3 evidence recorded against the real providers.
- **Preview provider seam (Story 30.6 — moved to Epics 35/38, 2026-12-15).** Epic 30's preview step
  calls `useLoopPreviews` (`apps/frontend/src/features/goal-router/hooks/useLoopPreviews.ts`), which
  returns both previews as `null` in M1 (honest `EmptyState`, no network call). The loop-owned
  read-only preview provider (Epic 30 AC3) is owned here (contract + endpoint/wiring +
  `standard_hsk` provider) and in Epic 38 (`fast_casual` provider); no preview endpoint exists in
  `ROUTE_PATTERNS` today (the proposed `GET /v1/goal-router/preview` in Story 30.6 is not
  implemented).
- **No router guard.** Epic 30's router is not guarded and has no `/learn/tone-gate` link (owner
  decision Q10 approved 2026-12-15 — UX sequencing only); `RequireToneGateGuard` stays on this epic's
  track-specific study queues.
- **Receiving obligation — moved Story 30.6 scope (recorded 2026-12-15).** Epic 35's BR must carry
  story ACs for: (a) the `LoopPreview` provider contract (`{ standardHsk, fastCasual }` with
  `LoopPreview | null` per loop); (b) the read-only proposed `GET /v1/goal-router/preview` endpoint
  and its `ROUTE_PATTERNS` / OpenAPI wiring (no route is declared today); (c) the `standard_hsk`
  provider; (d) the goal-router preview step consuming real providers (replacing the M1
  `useLoopPreviews` null seam); (e) a real sample of both loops rendered — the `standard_hsk` provider
  is real here and a fixture provider fills the `fast_casual` slot, with a null provider rendering the
  honest `EmptyState`; (f) preview-does-not-commit with real providers (preview leaves
  `PhaseGate.track` unchanged / no `LearnerTrackHistory` row; RTL no decision POST, no storage write;
  commit → one POST + one `goal_router` history row); (g) AC3 evidence recorded against the fixture
  provider. **S-01 ownership split (recorded 2026-12-16):** Epic 35 owns the `LoopPreview` contract,
  the endpoint and its wiring, the `standard_hsk` provider and the preview step, and proves **both**
  loops render with a fixture provider — **Epic 35 closes without Epic 38**. Epic 38 owns the real
  `fast_casual` adapter against the same contract and the both-real integration test; the edge is
  **35 → 38 only** (38 lists 35; 35 does not list 38).
- **Cross-reference gap — closed 2026-12-15.** The `Dependencies` line now lists 30 (updated
  2026-12-15 from `needs 27 (dimensions, track), 28 (dataset) and 29`); this section remains the
  incoming record.

## Amendments in force (BR)

- **A28 — two preconditions** (`epics-25-49.md#2026-audit-amendments-po--designer-2026-10-26`), applied at
  BR time; the amendment wins where it conflicts with the body:
  1. **Split the session picker out of `ReviewView`** before the comprehension surface lands — Review is
     the canonized North Star and must not host its own picker inside the Focus column.
  2. **Scope interleaving to confusable-similar categories only** — the interleaving meta-analysis
     cautions against it for words generally; only discrimination learning benefits.

---

Back to the index: [Epic Plan 25-49](../epics-25-49.md)
