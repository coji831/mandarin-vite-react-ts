---
purpose: "Epic 36 pack — Writing Practice Surface: goal, scope, seam contracts, story table with the 50% pause point, acceptance criteria, deferrals, edge cases, design note, verification-at-close record"
status: in-progress
last-verified: 2026-12-19
type: planning
---

# Epic 36: Writing Practice Surface

**Status:** in-progress — planned 2026-12-19 on the binding text
[`docs/planning/epics/epic-36.md`](../../planning/epics/epic-36.md) (wins on conflict). Carries MVP-07.
Depends on 27, 28, 35 (all `completed`). Blocks 38 (consumes the rating route and `HANDWRITING_SUPPRESSED`).
Release gate: 48. **50% pause point: after story 36-3** (story 3 of 6).

## Goal

Handwriting becomes a studied skill: a guided trace with a self-grade, and a rating that writes the
`handwriting` dimension. The app already renders stroke order; this epic adds the trace, the grade and the
rating path.

## Scope

**In:** trace-and-self-grade canvas for the 100-character HSK 1–2 writing subset (ghost trace, animated
stroke guide, freehand, reference reveal, two-state self-grade `needs_practice` / `got_it`); the rating route
`POST /v1/study/handwriting/rate` with subset enforcement and the fast_casual suppression; mobile-first layout
at 320 px; the widened scope carried from 27/28 (writing-list transcription, stroke-resolution check,
checksum/manifest defect, 1,100-character deferral record); writing-subset copy (UI-FIX-02).

**Out:** 60 fps automated stroke validation (EXP-03, post-v1); stroke-order error detection; proportion
scoring; calligraphy or radical etymology views. Authoring of the 1,100 writing characters above L2 → **not
v1** (recorded in the content-plan deferral register; EXP-01 owns HSK 3–4 writing).

## Seam contracts

- `POST /v1/study/handwriting/rate` — body `{ itemType: "character" | "word", itemId, mode: "guided_trace" | "clean_recall", self_grade: "needs_practice" | "got_it" }` — consumed by the canvas (36-3) and by 38.
- Error `422 INVALID_SYLLABUS_OR_SUBSET` — non-subset character or word with a non-subset character — consumed by the canvas and by the e2e.
- Error `403 HANDWRITING_SUPPRESSED` — study track `fast_casual` — owned here, consumed by 38 (never redeclared).
- `ROUTE_PATTERNS.studyHandwritingRate` in `packages/shared-constants` (`index.js` + `index.d.ts`).
- The route passes `skillDimension: "handwriting"` into the review write; `POST /v1/review/result` keeps its current contract (it ignores `skillDimension` today and is not changed here).

## Stories

| #    | Story                                                                  | Status    | Commit |
| ---- | ---------------------------------------------------------------------- | --------- | ------ |
| 36-1 | Seam contracts: route key, error codes, types                          | planned   | —      |
| 36-2 | Rating route: subset 422, fast_casual 403, write                       | planned   | —      |
| 36-3 | Trace-and-self-grade canvas (CharacterStrokePlayer + freehand overlay) | planned   | —      |
| 36-4 | Mobile 320 px layout and e2e                                           | completed | —      |
| 36-5 | Writing-subset copy (UI-FIX-02) and reachable-set check                | completed | —      |
| 36-6 | Widened scope: transcription, stroke check, manifest, deferral record  | completed | —      |

## Acceptance criteria

- [ ] A learner completes a trace-and-self-grade cycle for any of the 100 subset characters on mobile; the grade writes the `handwriting` dimension only (36-2, 36-3).
- [ ] A non-subset character is rejected at the API with 422 `INVALID_SYLLABUS_OR_SUBSET`, not only hidden in the UI (36-2, API test).
- [ ] The canvas works at 320 px with no clipped grid or controls and no horizontal scroll (36-4, e2e at 320 px).
- [ ] Self-grade is the only grading mechanism; no stroke-coordinate validation exists in the code path (36-3, asserted by a test that greps the path for stroke-coordinate validation and finds none).
- [ ] The subset count in the dataset (100) matches the reachable set in the canvas (36-5).
- [ ] Widened scope recorded in the verification artifact: 27-7 AC1/AC4 transcription (or the shortfall), 27-7 AC3 stroke check outcome, the S-16 checksum/manifest fix, the 1,100-character deferral (36-6).
- [ ] UI-FIX-02 copy rendered verbatim: "Official HSK 1–2 Writing Subset: 100 chars (80% of study focuses on recognition)" (36-5).

## Deferrals

- 60 fps stroke validation → EXP-03 (post-v1; replaces the self-grade when it lands).
- 1,100 writing characters above L2 → not v1; content-plan deferral register; EXP-01 owns the HSK 3–4 slice.
- Syllabus writing-list source → owner attaches the official 2025 PDF or an approved transcription; if not obtainable, ship the derived 100 and record the shortfall (36-6).

## Edge cases

- **Guest:** the canvas is available to guests for the subset; the rating route requires an authenticated user and returns the existing 401 otherwise.
- **Empty:** a character with no stroke data shows a message and the self-grade is disabled — never a blank canvas.
- **Error:** a failed rating POST keeps the self-grade visible with an `role="alert"` message and does not advance.
- **Loading:** the stroke library loads lazily; the canvas shows a `role="status"` placeholder until ready.
- **Offline:** the stroke library is CDN-fetched; without network the canvas shows the loading error state, and the rating is queued nowhere (no offline write in v1).

## Design note (UI epic)

Archetype: `wizard` (Focus, 720 px; `Progress` + step text; one step visible; one task, one CTA: practise → grade → done) — `docs/guides/design/page-archetypes.md:566-605`.

| Component          | Source                                                                           | States                                                                    |
| ------------------ | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| Trace canvas frame | local `CharacterStrokePlayer` + freehand overlay (no spine canvas export exists) | default, focus-visible, active (drawing), disabled, loading, empty, error |
| Self-grade control | `Button` pair (native)                                                           | default, hover, focus-visible, active, disabled, loading, error           |
| Step progress      | spine `Progress` + text                                                          | default, empty                                                            |
| Subset copy        | text token                                                                       | default                                                                   |

Touch targets ≥ 28 px (`--size-touch`); the primary CTA clears 44 px. Focus ring 2 px, 3:1, on `:focus-visible`. Forced-colors block on the stroke guide and the grade control. Reduced motion disables the animated stroke guide.

## Verification (at close)

Recorded in `verification-artifact-36-*.md` at close. Tier 1 + Tier 2 via `quality-gates`.
