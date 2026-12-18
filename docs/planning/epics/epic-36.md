---
purpose: "Writing practice surface — a trace-and-self-grade mode over the existing stroke player, plus the handwriting rating path. Carries MVP-07. Net-new UI."
status: ratified
last-verified: 2026-12-16
type: planning
epic-status: completed
dependencies: [27, 28, 35]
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
- **Handwriting rating seam contract (first story, closure clauses 3 and 4 — recorded 2026-12-16):**
  the rating route `POST /v1/study/handwriting/rate` in `ROUTE_PATTERNS` and its two error codes in
  the error contract — `HANDWRITING_SUPPRESSED` (403 when `track = fast_casual`) and
  `INVALID_SYLLABUS_OR_SUBSET` (422 for a non-subset character) — are owned here and land with the
  route. Epic 38 consumes the suppression and never redeclares it. Source: research Stage 4 API
  contracts §2/§4. Measured 2026-12-16: `ROUTE_PATTERNS` has no `/v1/study/*` route
  (`packages/shared-constants/src/index.js:7-68`) and `POST /v1/review/result` passes no
  `skillDimension` (`apps/backend/src/modules/review/nest/review-nest.controller.ts:123-127`).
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
   _(Corrected 2026-12-16, closure clause 1: the 1,100 characters above L2 are recorded in the content
   plan / deferral register, never authored in v1 — the HSK 1-2 authoring cap and EXP-01's HSK 3-4
   slice own them; the S-16 checksum/manifest half (Incoming from Epic 28, 2026-12-16) closes in the
   same verification artifact.)_
7. **UI-FIX-02 (recorded 2026-12-16):** the canvas renders the writing-subset copy "Official HSK 1–2
   Writing Subset: 100 chars (80% of study focuses on recognition)" (story assertion).

**UI scope:** `UI: wizard archetype (one task, one CTA: practise → grade → done) — resolves at BR against
spine.` Needs spine's `InkCanvas` frame; Mandarin keeps the hanzi-writer internals.
_(Premise corrected 2026-12-15, re-measured 2026-12-16: `@coji831/spine-react` 0.10.0 does not export
`InkCanvas` and it is not in `.github/component-registry.json` — spine is imported directly since the
barrel stopped re-exporting it, so the package's export list is the criterion; resolve the canvas frame
against the spine registry / design gate at BR time. Scope unchanged.)_
_(Answered 2026-12-16: no spine export is a canvas — `@coji831/spine-react` 0.10.0 exports 45 names,
none of them a canvas (`apps/frontend/node_modules/@coji831/spine-react/dist/index.d.ts`) — and the
registry's canvas is this repo's own `CharacterStrokePlayer` + `AnimationCanvas`
(`.github/component-registry.json`). The frame is that component plus a freehand layer, with the
spec-first registry entry added at BR; `docs/guides/design/spine-usage.md` §1 forbids a local copy of a
spine export, and a drawing surface is product-specific.)_

**Dependencies:** needs 27 (the dimension and the rating path), 28 (subset tags) and 35 (the queue that schedules writing). **Blocks:** 38 (it consumes this epic's handwriting rating route and `HANDWRITING_SUPPRESSED`), 41's optional writing tier; 48 is the release gate. _(Updated 2026-12-16, closure clauses 2 and 4: 38 added — the rating route is this epic's, so 38 closes after 36; the roadmap DAG needs the `36 → 38` edge.)_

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

## Incoming from Epic 31 (recorded 2026-12-17)

- **The #10 data-density contract stays deferred to this epic.** Epic 31 (A36 Option A, adopted
  2026-12-16) accepted the live bullet at `docs/guides/design/uiux-fundamentals.md:35,41` as the
  contract in force; no separate dense-data spec exists (`data-density-spec.md` was retired
  2026-10-31; no spec invented in Epic 31).

---

## BR pre-answers (resolved from research/docs, recorded 2026-12-16)

Research pack = `_archive/pinyinpal-vision/research/` in the owner's hub archive (Resume repo).

- **Is self-grade the v1 canvas mechanic?** Yes — guided trace-and-self-grade for the 100-char subset
  with no stroke-coordinate validation: ADR-04, PoC 2's binary fallback (`Stage 1 ... Technical Proof
of Concept (PoC) Design.docx`), MVP-07, and the v1 boundary matrix (`Stage 2 ... MVP vs. Mid-Size
Feature Boundary.docx` §3 "Guided trace-and-self-grade canvas strictly for HSK 1–2 writing subset").
- **Is 60 fps stroke validation deferred?** Yes: EXP-03 ("60fps Real-Time Stroke Validation Engine",
  the 400-char HSK 3-4 writing set) and the boundary matrix put real-time validation in Mid-Size.
- **UI-FIX-02 copy.** `Official HSK 1–2 Writing Subset: 100 chars (80% of study focuses on
recognition)` on S-04 and S-06 (`Stage 3 ... Usability Testing & Heuristic Audit Report.docx`,
  UI-FIX-02 row).
- **Is there a spine canvas (`InkCanvas`)?** No: `@coji831/spine-react` 0.10.0 exports 45 names, none
  a canvas (`apps/frontend/node_modules/@coji831/spine-react/dist/index.d.ts`); the registry's canvas
  is local (`CharacterStrokePlayer`, `AnimationCanvas`, `.github/component-registry.json`) and
  `docs/guides/design/spine-usage.md` §1 says import spine's or compose locally, never a second copy.
  Frame = `CharacterStrokePlayer` + a freehand overlay.
- **Archetype.** `wizard` (Focus, 720px; step position = `Progress` + text; one step visible) —
  `docs/guides/design/page-archetypes.md:566-605`; one task, one CTA.
- **Touch target and viewport.** Touch targets >= 28px (`--size-touch`, 2.5.8) and 320px reflow with
  no horizontal scroll — `docs/guides/design/page-archetypes.md:300,652`.
- **Is the rating path `POST /v1/review/result`?** Not as it stands: the Nest route passes only
  `itemType/itemId/rating` (`review-nest.controller.ts:123-127`) and ignores `skillDimension`. The
  research contract is `POST /v1/study/handwriting/rate` with `mode (guided_trace, clean_recall)` and
  `self_grade (needs_practice, got_it)` (Stage 4 API contracts §4), 422 `INVALID_SYLLABUS_OR_SUBSET`
  for non-subset and 403 `HANDWRITING_SUPPRESSED` for `fast_casual` (§2).
- **Where does the subset come from?** `Character.isHskHandwritingSubset`, derived L1-2, 100 rows
  (`content/seed/phase2/character-tags.json` `derivedFrom`; `apps/backend/prisma/schema.prisma:242`);
  the syllabus writing list is image-only and was not transcribed (Epic 27 BR README:365,412).
- **Stroke data source.** `hanzi-writer-data` is fetched from its CDN at runtime, so the
  stroke-resolution check (27-7 AC3) has to be run network-capable (Incoming from Epic 27).
- **Does the rating route carry the tone-gate guard?** BM-3 gates track-specific study surfaces
  (`docs/business/business-model.md:68-70,152`); recommended: yes, wrap it with the shipped
  `RequireToneGateGuard` (Epic 29) as 35/38's study routes do — set at BR; if so 36 lists 29 (shipped).
- **What is the checksum/manifest half?** `content/seed/manifest.json` records per-file
  `{entries, sha256}`; the checksum generator writes `entries: 0` for object-rooted phase-2 files and
  the two filtered counts are recorded as an architect question (Epic 28 BR README:79-84,159-164).

**Owner-only decisions:**

- **Which source does the writing-list transcription read?** The 2025 syllabus writing list is
  image-only, not in this repo, and the 2026 audit could not load it (A27; Epic 27 BR README:412).
  **Recommended default:** the owner attaches the official 2025 syllabus PDF (or an approved
  transcription); if it cannot be obtained, ship the derived 100 and record the shortfall.
- **Who owns the 1,100 writing characters above L2 after v1?** EXP-01 names 400 writing chars (HSK
  3-4) and the HSK 5-9 tier is "deferred" with no epic (research boundary §3). **Recommended
  default:** 400 to EXP-01, the rest stay a recorded deferral in 36's content-plan line; nothing
  authored in v1.

---

Back to the index: [Epic Plan 25-49](../epics-25-49.md)
