---
purpose: "Writing practice surface — a trace-and-self-grade mode over the existing stroke player, plus the handwriting rating path. Carries MVP-07. Net-new UI."
status: ratified
last-verified: 2026-12-16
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
- **Widened scope carried from Epics 27 and 28 (recorded 2026-12-16, S-16 — dependency on 27 and 28):**
  the syllabus writing-list transcription and character-label reconciliation (27-7 AC1), the
  stroke-resolution check (27-7 AC3), the 1,200-entry source-list transcription (27-7 AC4) and the
  **1,100 writing characters above L2** (28-4 AC5). The writing list is image-only; transcription and
  a network-capable stroke-resolution check (`hanzi-writer-data` CDN) are this epic's work.
- **Writing-subset copy (UI-FIX-02, recorded 2026-12-16):** the canvas surfaces the copy "Official HSK
  1–2 Writing Subset: 100 chars (80% of study focuses on recognition)" (definition source: Stage 3
  usability audit, hub archive
  `_archive/pinyinpal-vision/research/Stage 3 UX_UI Design_ Usability Testing & Heuristic Audit Report (v1 MVP).docx`).

**Boundary — NON-GOALS (OUT):** 60 fps automated stroke validation (pack EXP-03, post-v1); stroke-order
error detection; proportion scoring; calligraphy or radical etymology views.

**Rough AC (7):**

1. A learner completes a trace-and-self-grade cycle for any of the 100 subset characters on mobile, and
   the grade writes the `handwriting` dimension only.
2. A non-subset character is rejected at the API, not merely hidden in the UI.
3. The canvas works at 320 px width without clipping the grid or the controls (e2e at that viewport).
4. Self-grade is the only grading mechanism in v1; no stroke-coordinate validation exists in the code
   path (asserted, so a later reader can see the fallback was deliberate).
5. The recognisable-character count in the dataset (100) matches the reachable set in the canvas.
6. Widened scope delivered (S-16): the syllabus writing-list transcription and character-label
   reconciliation are recorded with their source (27-7 AC1/AC4), the stroke-resolution check is
   performed and its outcome recorded (27-7 AC3), and the **1,100 writing characters above L2** are
   carried into the content plan (28-4 AC5) — each verified in the epic's verification artifact.
7. **UI-FIX-02 (recorded 2026-12-16):** the canvas renders the writing-subset copy "Official HSK 1–2
   Writing Subset: 100 chars (80% of study focuses on recognition)" (story assertion).

**UI scope:** `UI: wizard archetype (one task, one CTA: practise → grade → done) — resolves at BR against
spine.` Needs spine's `InkCanvas` frame; Mandarin keeps the hanzi-writer internals.
_(Premise corrected 2026-12-15, re-measured 2026-12-16: `@coji831/spine-react` 0.10.0 does not export
`InkCanvas` and it is not in `.github/component-registry.json` — spine is imported directly since the
barrel stopped re-exporting it, so the package's export list is the criterion; resolve the canvas frame
against the spine registry / design gate at BR time. Scope unchanged.)_

**Dependencies:** needs 27 (the dimension and the rating path), 28 (subset tags) and 35 (the queue that schedules writing). **Blocks:** 41's optional writing tier; 48 is the release gate.

**Close criteria:** story docs + impls including one mobile story; Tier 1 + Tier 2; verification artifact
with the API rejection and the 320 px evidence.

## Incoming from Epic 27 (recorded 2026-12-13)

- `Character.isHskHandwritingSubset` currently flags a **derived** 100 (L1–2 by `frequencyRank`). The syllabus's
  own writing list is 1,200 entries (0 at L1, 100 at L2) and is image-only; relabel the tag from that list when
  it is transcribed, and take the remaining 1,100 writing characters here.
- The stroke reference could not be validated offline: `hanzi-writer-data` is fetched from a CDN at runtime.
- **Scope moved from Epic 27 (recorded 2026-12-15):** the syllabus writing-list transcription and
  character-label reconciliation (27-7 AC1), the stroke-resolution check (27-7 AC3) and the
  1,200-entry source-list transcription (27-7 AC4) are carried here; Epic 27 stays closed/completed.

## Incoming from Epic 28 (recorded 2026-12-15)

- **1,100 writing characters + syllabus writing-list transcription (28-4 AC5).** Epic 28's deferral
  register records the syllabus writing-list transcription and the 1,100 writing characters above L2
  as Epic 36's; `content/seed/phase2/character-tags.json`'s `derivedFrom` line names it. This section
  is the dedicated receiving record (added 2026-12-15; the item was previously referenced only under
  `## Incoming from Epic 27`). Scope unchanged.

## Incoming from Epic 28 (recorded 2026-12-16)

- **Checksum-generator defect (`entries: 0`) + filtered-counts manifest — S-16 owner assignment.**
  Epic 28's unowned checksum defect (`verify-pipeline.ts` writes `entries: 0` for object-rooted phase-2
  seed files) and the manifest question (per-file `{entries, sha256}` only; HSK 1–2 coverage 1,244
  distinct / 1,261 junction rows of 11,042; grammar 16 of 21) were assigned 2026-12-16 (S-16): the
  writing-content checksum/manifest half is this epic's (recorded in the Epic 28 implementation README
  `### Carry-forward`, 2026-12-15).

---

Back to the index: [Epic Plan 25-49](../epics-25-49.md)
