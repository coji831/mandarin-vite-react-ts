---
purpose: "Standard HSK loop — weighted queue composition over the existing review and quiz lanes, with the 80/20 recognition-vs-writing split. Carries MVP-05 and MVP-06."
status: ratified
last-verified: 2026-12-18
type: planning
epic-status: completed
dependencies: [27, 28, 29, 30, 31]
---

# Epic 35 — Standard HSK Loop _(Sprint 3-5, Core Loop)_

> **Closed 2026-12-18 (35-1–35-16).** All thirteen ACs and the Tier 1 + Tier 2 close evidence are recorded in the epic pack's verification artifact ([`docs/epics/epic-35/verification-artifact-35-16.md`](../../epics/epic-35/verification-artifact-35-16.md)).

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
- **`LoopPreview` seam contract (first story, closure clauses 3 and 4 — recorded 2026-12-16):**
  `LoopPreview` (`track`, `title`, `summary`, composition bands, `sampleItems`) and the provider
  contract `{ standardHsk, fastCasual }` with `LoopPreview | null` per loop, in `packages/shared-types`
  — landed by this epic in its first story alongside the mastery seam. Epic 38 imports the type and
  implements the `fast_casual` adapter; no epic redeclares the type locally. (Shape source:
  `story-30-6-preview-both-loops-provider-seam.md` AC1–AC2.)
- **Composition rule, not a new screen.** Weighting is enforced by what the queue composer admits:
  40-50% listening and speaking, 40-45% reading and recognition, 10-15% writing. The pack's S-04 "Home &
  Daily Queue" is deliberately not built; the dashboard rail is the surface.
- **Recognition queue** covers 100% of HSK 1-2 words through `digital_recognition`; **writing queue** is
  filtered strictly by `is_hsk_handwriting_subset`, never a non-subset character.
- **Grammar in sequence:** 70 → 148 HSK 1-2 structures, weighted alongside reading once the learner is
  past the foundation block; Pinyin removed from default textbook dialogues at that point.
  _(Corrected 2026-12-16, closure clause 1: the grammar block is 35's; "Pinyin removed from default
  textbook dialogues" is Epic 39's server-side render mode (its zero-permanent-ruby rule; 39 closes
  after 35), not a 35 close condition.)_
- **Speaking surfaces into the loop** — formulaic chunk frames appear alongside new vocabulary. The
  weekly speaking target rail (originally "the weekly speaking target from 37 is visible from here
  rather than discovered later") is Epic 37's (its own boundary; 37 lists 35), so 35 closes without 37
  _(corrected 2026-12-16, closure clauses 1 and 6: the target's visibility on the shared dashboard rail
  is 37's deliverable, not a 35 close condition)_.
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
   link. _(Measured 2026-12-16, stale-premise check: no "Switch to Immersion" control exists in
   `apps/frontend/src` — the AC closes on asserting no unbadged immersion control is present.)_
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
    _(Corrected 2026-12-16: in the research the < 300 ms figure is a learner-retrieval budget — CR
    spec §2.2 reads "to train rapid (<300ms) retrieval rather than word-by-word translation" — not a
    server response time. Read AC12 as a chunk-drill presentation requirement; do not assert it as an
    API latency test.)_
13. **Seam contract (closure clause 3, recorded 2026-12-16):** `isMastered` and `getStudiedSet` are
    exported from `packages/shared-constants` with the locked `audio_spoken` predicate (stability ≥ 21
    days, ≥ 3 successful productions across ≥ 2 sessions); a contract test pins the predicate, and
    Epics 39/40/41/42/44 import the shared exports rather than declaring local copies.

**UI scope:** `UI: dashboard daily-plan strip (existing overview archetype) + the two existing session
routes. No new page archetype.`

**Dependencies:** needs 27 (dimensions, `track`), 28 (dataset), 29 (the shipped gate guard that opens the queue), 30 (`track`, goal state) and 31 (the gate's orchestrator and wizard — the moved 29-3/29-5/29-6; the gate must be passable before the queue opens). **Blocks:** the epics whose dependency lines declare this epic — 36, 37, 38 (the real `fast_casual` adapter against the `LoopPreview` contract — edge 35 → 38 only, S-01), 39, 40, 41, 42, 43, 44, 47 and 49, plus 48 (release gate); 43/44 added 2026-12-16 (their context snapshot / AC3 whitelist import `getStudiedSet`). _(Rewritten 2026-12-16: 31 added (29 → 31 re-slice); 38 added (it lists 35 after the S-01 ownership split — 35 owns the contract, 38 the adapter); the mastery seam contract moved here from Epic 39 (recorded 2026-12-16, closure clause 3 — 35 closes before 39); the 2026-12-15 line stood before this.)_ _(Recorded 2026-12-16, closure clause 2: 31 is an earlier-closing epic — its M1 closes on the seam plus a fixture scorer (`epic-31.md`) — so the 31 edge is start order only; 35 closes on the shipped 29 guard plus a fixture gate-pass state (clauses 2 and 5) and never waits on Q11 or on 31's M2.)_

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

## Incoming from Epic 31 (recorded 2026-12-17)

- **Epic 31 closed 2026-12-17 on M1 (31-2–31-10).** Shipped: the scoring seam contract in
  `packages/shared-types` (`ToneF0Sample`, `ToneSyllableVerdict`, `ToneScoreVerdict`,
  `ToneGateFailingPair`, `ToneGateAttemptResponse`, `toneGateAttemptBudget`); the
  `POST /v1/tone-gate/attempts` orchestrator (sole server-side writer of
  `PhaseGate.toneGatePassed`/`toneGatePassedAt`, guest `toneGateToken` issued on pass);
  `POST /v1/speaking/attempts`; the guest attempt budget (`toneGateAttemptBudget` + the per-guest
  attempt counter: 3+3 daily quota, 3-scored-attempt gate sub-cap, 4th attempt self-check with 0
  scoring calls); the `/learn/tone-gate` wizard and `/learn/speaking`
  (`?format=shadowing|read-aloud`).
- **Still carried forward to this epic:** applying `RequireToneGateGuard` on this epic's
  track-specific study-queue routes. The guard contract is shipped by Epic 29; Epic 31 wrote the pass
  state (`PhaseGate.toneGatePassed`/`toneGatePassedAt`) — the guard application on study-queue
  routes remains this epic's work. (The goal router now links to `/learn/tone-gate` when the gate is
  unpassed — Story 31-9, link-only, still unguarded.)
- **Fixture scorer only in M1.** Epic 31 M1 runs on the fixture scorer (`NotConfiguredToneScorer` →
  503 `SCORER_UNAVAILABLE`, never a pass); production gate passability waits for M2 (the vendor
  scorer and the accepted Q11 validation-pass record, Story 31-1).

## Incoming from Epic 41 (recorded 2026-12-20)

- **PS-02 audio exclusion for bridge carried drills is deferred to this epic.** Epic 41 story 41-6
  (AC11, un-ticked) could not wire the exclusion into the bridge module, which has no drill composer and
  no item-list read route. The Standard-track suppression is applied by this epic's
  `StudyQueueCandidateProvider` (`apps/backend/src/modules/study/services/StudyQueueCandidateProvider.ts`),
  which already applies the `isMastered` suppression over `audio_spoken`. No change to this epic's locked
  predicate or AC boxes is implied. Source: [story 41-6](../../epics/epic-41/story-41-6-srs-carry-maintenance.md).

## Amendments in force (BR)

- **A28 — two preconditions** (`epics-25-49.md#2026-audit-amendments-po--designer-2026-10-26`), applied at
  BR time; the amendment wins where it conflicts with the body:
  1. **Split the session picker out of `ReviewView`** before the comprehension surface lands — Review is
     the canonized North Star and must not host its own picker inside the Focus column.
  2. **Scope interleaving to confusable-similar categories only** — the interleaving meta-analysis
     cautions against it for words generally; only discrimination learning benefits.

---

## BR pre-answers (resolved from research/docs, recorded 2026-12-16)

Research pack = `_archive/pinyinpal-vision/research/` in the owner's hub archive (Resume repo).

- **Which bands, and which split?** 40-50% listening and speaking / 40-45% reading and recognition /
  10-15% writing; the 80/20 figure is characters only (80% recognition effort, 20% writing, the
  100-char subset). Source: `Stage 2 Curriculum Specification_ Skill-Weighting & Month-4 Pivot
Rules.docx` §2.1 table + CR-02; tracker MVP-05/MVP-06.
- **Tone-gate threshold (16 of 20) — is it 35's?** No: `GATE_THRESHOLDS.TONE_GATE_MIN_CORRECT_PAIRS
= 16` (`apps/backend/src/config/gate-thresholds.ts:31`, owner-approved 2026-12-14; Epic 29 BR
  README:100-102). 35 tests the queue with a fixture `toneGatePassed` state.
- **Where is the gate guard?** `RequireToneGateGuard` returns 403 `TONE_GATE_REQUIRED`
  (`apps/backend/src/nest/guards/require-tone-gate.guard.ts:41-43`); the queue-half route-matrix test
  on 35's first study-queue route is this epic's (Incoming from Epic 29).
- **Which route is the composed queue?** Research names `GET /v1/study/queue` returning
  `active_track`, `skill_weights` and due items grouped by `skill_mode` (`Stage 4 ... Path-Switching
& Core Loop API Contracts.docx` §4); `ROUTE_PATTERNS` has no `/v1/study/*`
  (`packages/shared-constants/src/index.js:7-68`). Default: one new guarded route;
  `/v1/review/items` and `/v1/quiz/questions` stay the delivery lanes it composes.
- **What shape is the `LoopPreview` contract?** `LoopPreview` = `track`, `title`, `summary`,
  composition bands, `sampleItems`; `GET /v1/goal-router/preview` returns
  `{ standardHsk: LoopPreview | null, fastCasual: LoopPreview | null }`
  (`docs/business-requirements/epic-30-goal-based-router/story-30-6-preview-both-loops-provider-seam.md`,
  AC1-AC2); the M1 hook `apps/frontend/src/features/goal-router/hooks/useLoopPreviews.ts` returns both
  `null`.
- **A28 (1) — what splits out of `ReviewView`?** The `ReviewPicker` rendered inside the Focus column
  (`apps/frontend/src/features/review/components/ReviewView.tsx:12,106`); split it before Q8 lands
  (`docs/planning/epics-25-49.md:159`, A28).
- **A28 (2) — what are "confusable-similar categories"?** The phonetic-series and homophone groups
  already in the tree: `ROUTE_PATTERNS.phoneticClusters`, `charactersPhonetic`, `charactersHomophones`
  (`packages/shared-constants/src/index.js:55-58`). Research: blocking beats interleaving for
  word-based material (g = -0.39) while interleaving helps similar-between-categories
  (`docs/business/research/research-findings-2026.md:214-216`); homophones collide in memory
  (CR spec §3.2). No new taxonomy.
- **PS-02 — what does suppression mean?** Items whose `audio_spoken` is mastered are excluded from
  beginner Pinyin and isolated audio-intro drills: CR spec §5.1 ("Preserve Spoken Mastery") and
  PS-02; mastered = this epic's `isMastered`.
- **Which item-type name is canonical in the review repair?** The closed set `SRS_ITEM_TYPES` —
  `pinyin-syllable`, `tone-syllable`, `radical`, `character-radical`, `word`
  (`packages/shared-constants/src/srs.js:25-31`); `char` is only a prefix match today
  (`apps/backend/src/modules/review/services/ReviewService.ts:297`). Collapse `char`, `char-radical`
  and `character` onto that set.
- **Q8 comprehension and the P3→4 gate.** Gate constants: comprehension quiz 0.6, known-word ratio
  0.9, 5 questions (`apps/backend/src/config/gate-thresholds.ts:16-22`); today's generator makes 5
  multiple-choice questions (`apps/backend/src/modules/quiz/strategies/ComprehensionQuizStrategy.ts:3`);
  ">= 1 typed answer" is the authoring rule Epic 26 codified (`docs/planning/epics/epic-26.md:58`).
  Q8 adds one typed-answer question.
- **Does 35 wait on Epic 31 or Q11?** No: 31's M1 closes on the seam plus a fixture scorer
  (`docs/planning/epics/epic-31.md`); 35 closes on the shipped 29 guard plus a fixture gate-pass
  state (clauses 2 and 5). No Q11 wait.
- **Is "Switch to Immersion" present to remove?** Measured 2026-12-16: no such control exists in
  `apps/frontend/src`; AC9 closes on asserting no unbadged immersion control is present.

**Owner-only decisions:**

- **Are the ~127 grammar patterns authored in v1 inside 35, or deferred?** D3 withdrew the 148 and
  assigned the authoring here (2026-12-14), while AC11 allows an EXP-01 deferral. **Recommended
  default:** author them in 35 — inside the HSK 1-2 authoring cap — and keep EXP-01 only as the
  measured-shortfall fallback AC11 already names.

---

Back to the index: [Epic Plan 25-49](../epics-25-49.md)
