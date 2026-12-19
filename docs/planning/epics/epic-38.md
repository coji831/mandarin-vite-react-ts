---
purpose: "Fast Casual loop — 80/20/0 audio-first composition with writing suppressed server-side. Carries MVP-09."
status: ratified
last-verified: 2026-12-16
type: planning
epic-status: completed
dependencies: [27, 28, 29, 30, 31, 35, 36]
---

# Epic 38 — Fast Casual Loop _(Sprint 3-5, Core Loop)_

**Goal:** a spoken-first track that is genuinely 0% writing. The same review and quiz lanes, composed
from `audio_spoken` and `digital_recognition` only, with every writing surface closed at the server.

**Carries:** MVP-09. **Implements BM-4** for the Fast Casual track: 80/20/0 with writing closed.

**Boundary — IN:**

- **Composition:** ~80% listening and speaking, ~20% Pinyin-supported reading, 0% handwriting, over the
  Top 200 glue words, survival phrases and natural phrasing (`nǐ chī le ma?` rather than textbook
  `nǐ hǎo ma?`).
- **Writing suppressed server-side:** any handwriting rating or writing-format quiz request returns
  `HANDWRITING_SUPPRESSED` for `track = fast_casual`. The client hides it too, but the server is the
  enforcement — the pack's CR-04 read as an invariant.
- **Audio-first session shape:** call-and-response chunks, timed response windows, and commute-friendly
  playback that needs no screen attention.
- **Same page, different content:** no Fast Casual home screen. The existing session routes serve it.

**Boundary — NON-GOALS (OUT):** the pivot and rolling preview (40); the reader's render modes
(39); any handwriting content whatsoever; a separate navigational structure.

**Rough AC (5):**

1. For `fast_casual`, no queue response contains a handwriting item, and no writing format appears in the
   quiz pool (integration test over a generated learner).
2. A direct API call to rate handwriting while `fast_casual` returns `HANDWRITING_SUPPRESSED` — the
   suppression is not client-only. _(Corrected 2026-12-16, closure clauses 2–4: the route
   `POST /v1/study/handwriting/rate` and the `HANDWRITING_SUPPRESSED` code (403; research Stage 4 API
   contracts §2) are owned by Epic 36 and land there as its first-story seam; 38 lists 36 and consumes
   the contract. The tree's only rating route, `POST /v1/review/result`, ignores `skillDimension`
   today — `review-nest.controller.ts:123-127`.)_
3. The listening-and-speaking share of a session lands inside the 80% band across a simulated week.
4. Glue words with `casual_spoken_rank` ≤ 200 are reachable and prioritised over lower-ranked words.
5. Switching the learner's track to `standard_hsk` re-admits writing on the next request, with no
   restart or logout.

**UI scope:** `UI: the two existing session routes with track-aware content; dashboard rail shows the
audio-first mix. No new archetype.`

**Dependencies:** needs 27, 28, 29 (the shipped gate guard), 30 (`track`, goal state), 31 (the gate's orchestrator and wizard), 35 (the `LoopPreview` contract, the preview endpoint and the `standard_hsk` provider — edge 35 → 38 only) and 36 (the handwriting rating route and the `HANDWRITING_SUPPRESSED` error contract that AC2 calls). **Blocks:** the epics whose dependency lines declare this epic — 39 (its assisted reading mode), 40 and 47, plus 48 (release gate); 49 follows transitively via 39 (re-measured 2026-12-16: 41 dropped — it lists 36, 39 and 40, not 38). _(Rewritten 2026-12-16: 31 and 35 added — S-01 makes 35 the contract owner and 38 the adapter; the 2026-12-15 line stood before this.)_ _(Updated 2026-12-16, closure clauses 2–4: 36 added — the handwriting rating route is Epic 36's first-story seam and this epic is its consumer, so 36 closes before 38; the roadmap DAG needs the `36 → 38` edge.)_

**Close criteria:** story docs + impls; Tier 1 + Tier 2; verification artifact with the suppression matrix
and the band test.

## Incoming from Epic 27 (recorded 2026-12-15)

- **Track-weighted queue composition reading `track` was deferred to Epics 35 and 38** (Epic 27 BR
  deferral table; Epic 27's close record omitted 38 — recorded here 2026-12-15). Compose from
  `SKILL_DIMENSIONS` (`audio_spoken`, `digital_recognition`, `handwriting`, `grammar_usage`),
  `PhaseGate.track` (null = not chosen; never default), `Word.casualSpokenRank`,
  `Character.isHskHandwritingSubset` and `Word.isFoundationalAnchor`.
- `PhaseGate.track` and append-only `LearnerTrackHistory` landed in Epic 27; the goal router (Epic 30)
  writes the first value through `LearnerTrackService.setTrack(..., TRACK_SOURCES.GOAL_ROUTER)`.
- `word` is deliberately absent from `getReviewItems`' SRS prefetch (`ReviewService.ts:282-287`)
  because its map key ignores the dimension; adding it needs a dimension-aware key (Epic 27
  carry-forward).

## Incoming from Epic 28 (recorded 2026-12-14)

- Pre-generated per-word audio assets at native and learner speed for the Top 200 are deferred here. Epic 28
  decision D4 added **no** `audioAssetUri` column and asserts only the resolved `POST /v1/tts` reference
  (`ttsAudio: "/v1/tts"`, `packages/shared-constants/src/index.js:9`).
- The audio capability (`apps/backend/src/modules/audio/`) uses the `tts/{hash}.mp3` path template
  (`TTS_STORAGE_PATH`) and the guide records one shared path namespace for on-demand and batch pre-gen
  (`docs/guides/integrations/tts-audio-pipeline.md`). The speed parameter and the asset store are an
  architect question at this epic's BR.
- Whether a live-synthesis probe is wanted for the Top 200 audio is an open question for this epic's BR:
  Epic 28's story 28.6 asserted the resolved `POST /v1/tts` reference only (input gate + route, no live
  synthesis, no billable assets).
- **Measured spoken frequency replacing the `frequencyRank` order (recorded 2026-12-15).** Epic 28's
  deferral register names Epics 35 and 38 as receivers for replacing the derived
  `casualSpokenRank`/`isFoundationalAnchor` ordering with measured spoken frequency; recorded here as
  a receiving obligation.
- **Promotion story for the report-only audio verdict (28-6 AC4, recorded 2026-12-15).** Epic 28's
  Story 28-6 AC4 records a report-only verdict and names **Epic 38** as the promotion story for the
  runtime/gate check; no Epic 38 AC carries it yet — recorded here as a receiving obligation for this
  epic's BR.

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
  Q11 record (the guard ships, the gate-pass state is a fixture in 38's tests).
- Epic 29's queue-half route-matrix check (Story 29-4 AC2) closes with this epic's first study-queue
  route.
- **Receiving obligation (recorded 2026-12-15):** Story 29-4 was re-sliced and completed for its
  delivered scope; its AC2 queue-half route-matrix verification moved here. Epic 38's first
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
  schema).
- **The goal router writes `track = "fast_casual"`** for everyday + handwriting `avoid`, or everyday +
  handwriting `some` with a horizon of `within_3m` / `3_to_6m` (`decideGoal` in
  `packages/shared-constants/src/goal-router.js`); every write goes through
  `LearnerTrackService.setTrack(..., TRACK_SOURCES.GOAL_ROUTER, goalProfile)`. Read `track`; do not
  write it. The endpoint is `POST /v1/goal-router/decisions`
  (`ROUTE_PATTERNS.goalRouterDecisions`, `RequireAuthGuard`).
- **Scope moved from Epic 30 (2026-12-15).** Story 30.6 (preview-both-loops provider seam and real
  sample) was moved here when Epic 30 closed its M1 scope (Story 30.6 is `deferred` in the Epic 30
  pack). Epic 38 owns the `fast_casual` provider against the same `LoopPreview` contract; Epic 35
  owns the contract itself, the read-only proposed `GET /v1/goal-router/preview` endpoint and its
  `ROUTE_PATTERNS` / OpenAPI wiring, the `standard_hsk` provider, and the goal-router preview step
  consuming real providers (replacing the M1 `useLoopPreviews` null seam). Story 30.6 AC summary
  carried here: (1) a real sample of both loops rendered from the providers; (2) a null provider
  renders the honest `EmptyState`, never a fabricated sample; (3) preview-does-not-commit with real
  providers (preview → `PhaseGate.track` unchanged / no `LearnerTrackHistory` row; RTL no decision
  POST, no storage write; commit → one POST and one `goal_router` history row); (4) AC3 evidence
  recorded against the real providers.
- **Preview provider seam (Story 30.6 — moved to Epics 35/38, 2026-12-15).** Epic 30's preview step
  calls `useLoopPreviews` (`apps/frontend/src/features/goal-router/hooks/useLoopPreviews.ts`), which
  returns both previews as `null` in M1 (honest `EmptyState`, no network call). The loop-owned
  read-only preview provider (Epic 30 AC3) is owned here (`fast_casual` provider) and in Epic 35
  (contract + endpoint/wiring + `standard_hsk` provider); no preview endpoint exists in
  `ROUTE_PATTERNS` today (the proposed `GET /v1/goal-router/preview` in Story 30.6 is not
  implemented).
- **No router guard.** Epic 30's router is not guarded and has no `/learn/tone-gate` link (owner
  decision Q10 approved 2026-12-15 — UX sequencing only); `RequireToneGateGuard` stays on this epic's
  track-specific study queues.
- **Receiving obligation — moved Story 30.6 scope (recorded 2026-12-15).** Epic 38's BR must carry
  story ACs for the `fast_casual` provider against Epic 35's `LoopPreview` contract, the real sample
  of the `fast_casual` loop rendered from providers, the null-provider honest `EmptyState`, and
  preview-does-not-commit with real providers (AC list shared with Epic 35's
  `## Incoming from Epic 30 (recorded 2026-12-15)`). **S-01 ownership split (recorded 2026-12-16):**
  Epic 35 owns the `LoopPreview` contract, the preview endpoint and its wiring, the `standard_hsk`
  provider and the preview step, and proves both loops render with a fixture provider — it closes
  without Epic 38. **Epic 38 owns the real `fast_casual` adapter and the both-real integration test**
  (the preview step rendered from both real providers); the edge is **35 → 38 only**.
- **Cross-reference gap — closed 2026-12-15.** The `Dependencies` line now lists 30 (updated
  2026-12-15 from `needs 27, 28 and 29`); updated again 2026-12-16 — 31 and 35 added; this section
  remains the incoming record.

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

---

## BR pre-answers (resolved from research/docs, recorded 2026-12-16)

Research pack = `_archive/pinyinpal-vision/research/` in the owner's hub archive (Resume repo).

- **The band.** Months 1-3 baseline = 80% listening and speaking / 20% Pinyin-supported digital
  reading / 0% handwriting: CR spec §3.1, CR-04, MVP-09, Fast Casual blueprint §2.1. The
  65-70 / 30-35 / 0 post-pivot band (CR spec §4.2) is Epic 40's, not 38's.
- **No grammar block.** The three Fast Casual bands sum to 100% and formal grammar is deferred on the
  track (Fast Casual blueprint §1.1 "deferring formal written grammar"); grammar is ramped only on the
  bridge (CR spec §5.1). So the `fast_casual` composer emits no `grammar_usage` block; tone-pair drills
  belong to the shared gate (29).
- **`HANDWRITING_SUPPRESSED`.** 403, on `POST /v1/study/handwriting/rate` while
  `active_track == 'fast_casual'` — Stage 4 API contracts §2 error table. The repo has no such code
  today (only `TONE_GATE_REQUIRED`, `require-tone-gate.guard.ts:41-43`); it lands with Epic 36's route
  as the seam (see Dependencies).
- **Timed response windows.** Tracker MVP-09 AC ("Drives immediate conversational turn practice
  under timed response windows"); the pack gives no duration — see Owner-only decisions.
- **Audio-first, commute-friendly.** Fast Casual blueprint §4.1 ("audio-first starters ... during
  commutes without requiring a screen"); CR spec §3.1 ("commute-friendly audio-first reflexes").
- **Top 200 glue words and the rank.** CR spec §3.1 names the top 200 spoken glue words (pronouns,
  question words, yào, xiǎng, kěyǐ); the column is `Word.casualSpokenRank`
  (`apps/backend/prisma/schema.prisma:492`), 200 rows (`docs/planning/epics/epic-28.md:17`).
- **The `fast_casual` adapter against 35's contract.** `LoopPreview` = `track`, `title`, `summary`,
  composition bands, `sampleItems`; `GET /v1/goal-router/preview` returns
  `{ standardHsk: LoopPreview | null, fastCasual: LoopPreview | null }`
  (`docs/business-requirements/epic-30-goal-based-router/story-30-6-preview-both-loops-provider-seam.md`);
  the M1 hook is `apps/frontend/src/features/goal-router/hooks/useLoopPreviews.ts`. 35 owns the
  contract, endpoint and preview step; 38 owns the adapter and the both-real test (S-01).
- **Reading `track`, never writing it.** `PhaseGate.track` (`apps/backend/prisma/schema.prisma:279`) is
  written only through `LearnerTrackService.setTrack(...)`; `LEARNING_TRACKS` is the closed set
  (`packages/shared-constants/src/learning-tracks.js`); `GET /v1/study/queue` reads the stored track
  per request (Stage 4 API contracts §4), which is what makes AC5's switch-without-logout hold.
- **Band tolerance and "writing format".** The research says ~80%; the test tolerance is set at BR
  (recommended 75-85% listening and speaking, 15-25% reading, exactly 0% handwriting). No existing
  quiz format writes the handwriting dimension today — the rating carries `skillDimension`
  (`apps/backend/src/modules/review/services/ReviewService.ts:402-460`).
- **Top 200 audio.** Pre-generated two-speed audio is deferred here (Epic 28 D4: no `audioAssetUri`
  column; `ttsAudio: "/v1/tts"`, `packages/shared-constants/src/index.js:9`; MVP-02 names
  native-speed + learner-speed metadata); the live-synthesis probe question is this epic's at BR
  (`docs/guides/integrations/tts-audio-pipeline.md`).

**Owner-only decisions:**

- **Timed response-window length.** The research requires the window but gives no duration.
  **Recommended default:** a 5 s answer window after each prompt (replay allowed), with the 15-min
  timer as the only control.

---

Back to the index: [Epic Plan 25-49](../epics-25-49.md)
