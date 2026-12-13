---
purpose: "Writing practice surface — a trace-and-self-grade mode over the existing stroke player, plus the handwriting rating path. Carries MVP-07. Net-new UI."
status: ratified
last-verified: 2026-12-12
type: planning
---

# Epic 36 — Writing Practice Surface _(Sprint 3-5, Core Loop)_

**Goal:** handwriting becomes a studied skill rather than an animation the learner watches. The app
already renders stroke order; this epic adds the part that is missing — a guided trace with a
self-grade, and a rating that writes the `handwriting` dimension.

**Carries:** MVP-07. **Net-new:** the only user surface the tracks require that has zero coverage today.

**Boundary — IN:**

- **Trace-and-self-grade canvas** for the 100-character HSK 1-2 subset: ghost trace overlay, animated
  stroke guide, freehand drawing, side-by-side reference reveal, then a two-state self-grade
  (`needs practice` / `got it`).
- **Reuses `CharacterStrokePlayer`** rather than a second hanzi-writer wrapper: the existing component
  owns the library and its cleanup, and this epic adds a quiz mode around it.
- **Rating path** writes `handwriting` for `itemType: "word"` where the word's characters are all in the
  subset, and for the character itself where it is in the subset.
- **Subset enforcement at the API**, not only in the UI: a non-subset request is rejected, matching 35's
  queue rule.
- **Mobile touch is the primary target** — generous hit area, no precision requirement, and a portrait
  layout that does not clip the grid.

**Boundary — NON-GOALS (OUT):** 60 fps automated stroke validation (pack EXP-03, post-v1); stroke-order
error detection; proportion scoring; calligraphy or radical etymology views.

**Rough AC (5):**

1. A learner completes a trace-and-self-grade cycle for any of the 100 subset characters on mobile, and
   the grade writes the `handwriting` dimension only.
2. A non-subset character is rejected at the API, not merely hidden in the UI.
3. The canvas works at 320 px width without clipping the grid or the controls (e2e at that viewport).
4. Self-grade is the only grading mechanism in v1; no stroke-coordinate validation exists in the code
   path (asserted, so a later reader can see the fallback was deliberate).
5. The recognisable-character count in the dataset (100) matches the reachable set in the canvas.

**UI scope:** `UI: wizard archetype (one task, one CTA: practise → grade → done) — resolves at BR against
spine.` Needs spine's `InkCanvas` frame; Mandarin keeps the hanzi-writer internals.

**Dependencies:** needs 27 (the dimension and the rating path), 28 (subset tags) and 35 (the queue that schedules writing). **Blocks:** 41's optional writing tier.

**Close criteria:** story docs + impls including one mobile story; Tier 1 + Tier 2; verification artifact
with the API rejection and the 320 px evidence.

## Incoming from Epic 27 (recorded 2026-12-13)

- `Character.isHskHandwritingSubset` currently flags a **derived** 100 (L1–2 by `frequencyRank`). The syllabus's
  own writing list is 1,200 entries (0 at L1, 100 at L2) and is image-only; relabel the tag from that list when
  it is transcribed, and take the remaining 1,100 writing characters here.
- The stroke reference could not be validated offline: `hanzi-writer-data` is fetched from a CDN at runtime.

---

Back to the index: [Epic Plan 25-49](../epics-25-49.md)
