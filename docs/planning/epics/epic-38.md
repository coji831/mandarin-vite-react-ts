---
purpose: "Fast Casual loop — 80/20/0 audio-first composition with writing suppressed server-side. Carries MVP-09."
status: ratified
last-verified: 2026-12-12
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

---

Back to the index: [Epic Plan 25-49](../epics-25-49.md)
