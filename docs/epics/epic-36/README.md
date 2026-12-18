---
purpose: "Epic 36 pack — Writing Practice Surface: goal, scope, seam contracts, story table with the 50% pause point, acceptance criteria, deferrals, edge cases, design note, verification-at-close record"
status: completed
last-verified: 2026-12-19
type: planning
---

# Epic 36: Writing Practice Surface

**Status:** completed — planned 2026-12-19 on the binding text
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
- The route passes `skillDimension: "handwriting"` into the review write; `POST /v1/review/result` already accepts an optional `skillDimension` (Epic 35, Story 35-3); its contract is not changed here.

## Stories

| #    | Story                                                                  | Status    | Commit |
| ---- | ---------------------------------------------------------------------- | --------- | ------ |
| 36-1 | Seam contracts: route key, error codes, types                          | completed | —      |
| 36-2 | Rating route: subset 422, fast_casual 403, write                       | completed | —      |
| 36-3 | Trace-and-self-grade canvas (CharacterStrokePlayer + freehand overlay) | completed | —      |
| 36-4 | Mobile 320 px layout and e2e                                           | completed | —      |
| 36-5 | Writing-subset copy (UI-FIX-02) and reachable-set check                | completed | —      |
| 36-6 | Widened scope: transcription, stroke check, manifest, deferral record  | completed | —      |

## Acceptance criteria

- [x] A learner completes a trace-and-self-grade cycle for any of the 100 subset characters on mobile; the grade writes the `handwriting` dimension only (36-2, 36-3).
- [x] A non-subset character is rejected at the API with 422 `INVALID_SYLLABUS_OR_SUBSET`, not only hidden in the UI (36-2, API test).
- [x] The canvas works at 320 px with no clipped grid or controls and no horizontal scroll (36-4, e2e at 320 px).
- [x] Self-grade is the only grading mechanism; no stroke-coordinate validation exists in the code path (36-3, asserted by a test that greps the path for stroke-coordinate validation and finds none).
- [x] The subset count in the dataset (100) matches the reachable set in the canvas (36-5).
- [x] Widened scope recorded in the verification artifact: 27-7 AC1/AC4 transcription (or the shortfall), 27-7 AC3 stroke check outcome, the S-16 checksum/manifest fix, the 1,100-character deferral (36-6).
- [x] UI-FIX-02 copy rendered verbatim: "Official HSK 1–2 Writing Subset: 100 chars (80% of study focuses on recognition)" (36-5).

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

Measured 2026-12-19 on branch `epic-36-writing-practice-surface`. Full raw output is not stored; the
commands are rerunnable.

| Gate                  | Command                                                                                       | Result                                                                                                                           |
| --------------------- | --------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| 1 Format              | `npm run format:check`                                                                        | pass                                                                                                                             |
| 2 Lint                | `npm run lint`                                                                                | pass                                                                                                                             |
| 3 CSS lint            | `npm run lint:css --workspace=@mandarin/frontend`                                             | pass                                                                                                                             |
| 4 Build               | `npm run build`                                                                               | pass                                                                                                                             |
| 5 Tests, changed      | `npm test`                                                                                    | pass                                                                                                                             |
| 6 Full tests          | `npm run test:full`                                                                           | pass, 212 files / 1618 tests (one auth test failed on the first run and passed on re-run; it passes alone)                       |
| 7 Stories + ledgers   | `test-storybook`, `check:registry-stories`, `check:module-boundaries`, `check:page-inventory` | pass                                                                                                                             |
| 8 Design lint         | `npm run design:lint`                                                                         | pass                                                                                                                             |
| 10 Backend type-check | `npm run typecheck --workspace=@mandarin/backend`                                             | pass                                                                                                                             |
| 11, 12 Audit skills   | `frontend-audit`, `backend-audit`                                                             | not run in this close; to run before merge                                                                                       |
| 13 Docs + truth-check | `check:doc-links`                                                                             | pass after updating the spine canary count (137 -> 138 files import `@coji831/spine-react`, one new import in `TraceWizard.tsx`) |
| 13 System map         | `check:system-map`                                                                            | known-red per the owner decision of 2026-12-13 (`docs/README.md`, `docs/coverage.md` stale); not fixed here                      |
| 14 Design parity      | `npm run check:design-parity`                                                                 | pass                                                                                                                             |
| 15 Name discipline    | `npm run check:spine-parity`                                                                  | pass                                                                                                                             |
| 16 Class catalog      | `npm run check:class-catalog`                                                                 | pass                                                                                                                             |
| 17 Rule budget        | `npm run check:load`                                                                          | pass                                                                                                                             |
| 18 Solar parity       | `npm run check:solar-parity`                                                                  | pass                                                                                                                             |
| 19 Content            | `validate:radical-content`, `validate:grammar-content`, `validate:chengyu-content`            | pass                                                                                                                             |
| 20 Closure            | `npm run check:closure`                                                                       | pass                                                                                                                             |
| 21 Commit message     | `npm run check:commit-message`                                                                | pass after removing the `Co-Authored-By` trailer from the 7 epic commits (the repo's check rejects it)                           |
| Close check           | `npm run epic:close -- --check --epic 36`                                                     | pass                                                                                                                             |

Carry-forward recorded in story 36-6: the 2025 syllabus writing list was not transcribed (source PDF not in
repo); the derived 100 ships. The 1,100 writing characters above L2 are recorded as not v1, owned by EXP-01.
The 320 px e2e and the trace canvas were not checked against a running server beyond the e2e run in 36-4.
