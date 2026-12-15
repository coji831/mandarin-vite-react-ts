---
purpose: "Fast Casual loop — 80/20/0 audio-first composition with writing suppressed server-side. Carries MVP-09."
status: ratified
last-verified: 2026-12-14
type: planning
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
   suppression is not client-only.
3. The listening-and-speaking share of a session lands inside the 80% band across a simulated week.
4. Glue words with `casual_spoken_rank` ≤ 200 are reachable and prioritised over lower-ranked words.
5. Switching the learner's track to `standard_hsk` re-admits writing on the next request, with no
   restart or logout.

**UI scope:** `UI: the two existing session routes with track-aware content; dashboard rail shows the
audio-first mix. No new archetype.`

**Dependencies:** needs 27, 28 and 29. **Blocks:** 39 (its assisted reading mode), 40 and 41.

**Close criteria:** story docs + impls; Tier 1 + Tier 2; verification artifact with the suppression matrix
and the band test.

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
  adopts it and does not build it. Only Story 29-3 (scoring orchestrator) and Story 29-5 (guest
  attempt budget) remain blocked on 34 → 31 → Q11.
- Epic 29's queue-half route-matrix check (Story 29-4 AC2) closes with this epic's first study-queue
  route.

---

Back to the index: [Epic Plan 25-49](../epics-25-49.md)
