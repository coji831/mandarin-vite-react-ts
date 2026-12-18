---
purpose: "Story 35-14 — useLoopPreviews wired to GET /v1/goal-router/preview and GoalRouterPreviewStep rendering real + fixture loop cards without committing"
status: completed
last-verified: 2026-12-18
type: story
---

# Story 35-14: Goal-Router Preview Step Consumes Real Providers

**Status:** completed

## Requirement

**As a** learner in the goal router, **I want** the preview step to show both loops from the real
providers (with a fixture for `fast_casual`) and never commit on preview, **so that** I can compare
loops before committing a track.

`useLoopPreviews` calls the real endpoint (`ROUTE_PATTERNS.goalRouterPreview`) and accepts an
injectable source; the preview step renders the real provider response (standard card + fast_casual
`Empty`) and both loop cards when a fixture provider is injected (P7; D3).

### Acceptance criteria

- [x] `useLoopPreviews` calls `ROUTE_PATTERNS.goalRouterPreview`, exposes `{ isLoading, error,
standardHsk, fastCasual, retry }`, and accepts an injectable source. _Verify: hook tests._ — The
      hook starts `isLoading` and fetches via `goalRouterService.fetchLoopPreviews()` (the only
      `apiClient` caller; fail-fast GET `ROUTE_PATTERNS.goalRouterPreview`); `useLoopPreviews`
      tests prove the real endpoint call (`useLoopPreviews.test.ts`), the injectable
      `LoopPreviewSource` with no network call, error → `retry`, and null-slot honesty; the service
      test (`goalRouterService.test.ts`) proves the GET path + 500 propagation with no write.
- [x] `GoalRouterPreviewStep` renders non-null loop cards, a null slot → honest `Empty`, loading
      `Skeleton` cards with `aria-busy`, error `Alert` + ghost `Button` retry; both loops render with
      the injectable fixture provider. _Verify: RTL tests._ — `GoalRouterPreviewStep.test.tsx`
      covers: real provider response → standard loop card (h3 title, track `Badge`, summary, band
      `Chip`s with percentages as text, 5 sample rows) + `fast_casual` per-slot `Empty`; both loop
      cards via `previewSource` fixture provider (`makeBothLoopsResponse`, 5 + 4 rows, no network);
      loading two `Skeleton` cards inside an `aria-busy="true"` labelled region; error `Alert` +
      ghost `Try again` retry; both-null existing `PREVIEW_EMPTY_*` Empty. The wizard integration
      suite covers loading/error/retry and both-loops fixture response end to end.
- [x] RTL proves preview issues no decision POST and no storage write; commit still issues one POST +
      one `goal_router` history row; AC3 evidence recorded. _Verify: RTL tests._ — **AC3 evidence:**
      (1) both loops rendered via the injectable fixture provider — `GoalRouterPreviewStep.test.tsx`
      "renders both loop cards with the injectable fixture provider" (`previewSource` returns both
      `standard_hsk` + `fast_casual`; 1 source call, 0 preview HTTP calls, no slot Empty) and
      `GoalRouterWizard.integration.test.tsx` "renders both loop cards when the preview endpoint
      returns both providers (fixture provider proof)" (both h3 cards, 0 POST, no storage key).
      (2) preview-does-not-commit RTL — `GoalRouterPreviewStep.test.tsx` "is read-only: no decision
      POST, no storage write, and no commit control" (0 POST, no `localStorage` writes, no Start
      control) and the step-4 integration test (one preview GET, 0 decision POST, no
      `pinyinpal.goalRouter.v1` write on the preview and back paths, including after returning to
      step 4). The unchanged registered-commit test still asserts exactly one POST with the raw
      answers and moves to the server confirmation; the backend `GoalRouterService` integration test
      (Story 30-3) owns the single `goal_router` `LearnerTrackHistory` row.
- [x] `GoalRouterCommitArea` is unchanged; the `fast_casual` null slot shows the pinned per-slot
      `Empty` copy. _Verify: RTL tests._ — `GoalRouterCommitArea.tsx` has no diff; the per-slot copy
      (`PREVIEW_SLOT_EMPTY_TITLE` / `PREVIEW_SLOT_EMPTY_DESCRIPTIONS.fast_casual`) is pinned in
      `constants/__tests__/copy.test.ts` and asserted in both `GoalRouterPreviewStep.test.tsx` and
      the wizard step-4 integration test; existing commit-area tests stay green.

### Rules

- Preview is read-only: no commit control in the step, no focus trap; existing `wizard` archetype
  (720 px), no new page archetype.
- Copy stays in `features/goal-router/constants/`; the existing `PREVIEW_EMPTY_*` copy is reused for
  the both-null case.
- Existing names stay: `GoalRouterPreviewStep`, `useLoopPreviews`.

## Verification

| Command                                                                                              | Result                                                                                                                                      |
| ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run test:changed:frontend`                                                                      | Pass — 16 changed test files / 98 tests                                                                                                     |
| `npm run build`                                                                                      | Pass — shared-utils + backend + frontend (`tsc -b && vite build`) exit 0                                                                    |
| `npm run format:check:changed`                                                                       | Pass — 18 changed files formatted                                                                                                           |
| `cd apps/frontend && npx vitest run --project='!storybook' src/features/goal-router src/pages/learn` | Pass — 17 files / 114 tests                                                                                                                 |
| `npm test`                                                                                           | Pass — frontend changed 16 files / 98 tests; shared-constants 9 / 73; shared-utils 3 / 82; backend no changed test files; shared-types none |
| `npm run lint`                                                                                       | Pass — 0 errors (30 pre-existing frontend warnings)                                                                                         |
| `npm run design-audit:foundation`                                                                    | Pass — 0 page-anatomy findings; full audit pinned baseline unchanged (271 errors / 391 warnings / 662 findings; 0 goal-router findings)     |
| `npm run check:registry-stories`                                                                     | Pass — 42 shared components                                                                                                                 |
| `npm run check:page-inventory`                                                                       | Pass — 23 entries (21 conforms, 2 diverges)                                                                                                 |
| `npm run check:design-parity`                                                                        | Pass — 45 token/var pairs                                                                                                                   |
| `npm run check:module-boundaries`                                                                    | Pass — shared never imports features/modules; naming guard clean                                                                            |
| `npm run check:doc-links`                                                                            | Pass — 127 current · 127 baseline · 0 new · 0 stale (788 scanned)                                                                           |

## Status

- Commits: `feat(story-35-14): render goal router preview from real providers`.
- Landed: `goalRouterService.fetchLoopPreviews()` (GET `ROUTE_PATTERNS.goalRouterPreview`, fail-fast);
  `useLoopPreviews` wired to the endpoint with `{ isLoading, error, standardHsk, fastCasual, retry }`
  and an injectable `LoopPreviewSource`; `GoalRouterPreviewStep` renders loop cards (h3 + track
  `Badge` + summary + band `Chip`s + sample rows), honest per-slot / both-null `Empty`, loading
  `Skeleton` with `aria-busy`, error `Alert` + ghost `Try again`; `constants/steps.ts` +
  `constants/copy.ts` pinned preview copy; `utils/loopPreview.ts` band-range formatting;
  `features/goal-router/docs/design.md` shipped structure (created; was docs debt); hook/component/
  service/utils/copy tests + wizard integration updates.
- Not done / limitations: the real `fast_casual` adapter is epic 38 (fixture provider proves both
  loops here); the frontend cannot observe the DB `goal_router` history row directly — the single
  POST is proven in RTL and the history row by the backend `GoalRouterService` integration test.
