---
purpose: "Story 48-11 - goal-router design-gate browser capture of /learn/goal-router at 1280 and 375 px, the 44 px touch-target check, and the recorded limitations"
status: completed
last-verified: 2026-12-23
type: story
---

# Story 48-11: Goal-router design-gate capture

**Status:** completed

## Requirement

**As a** platform owner, **I want** the goal-router screen captured in a browser against its design spec, **so that** the Epic 30 design gate is closed with evidence.

The route is `apps/frontend/src/router/LearnRoutes.tsx:64` (`goal-router`, mounting `GoalRouterPage`). The design doc exists at `apps/frontend/src/features/goal-router/docs/design.md`, so this story is capture only; the earlier "design.md absent" premise is stale.

### Acceptance criteria

- [x] A browser capture of `/learn/goal-router` is recorded and compared with the design doc. Evidence: 22 screenshots in `docs/epics/epic-48/evidence/48-11/` (table below); comparison in "State comparison".
- [x] Any deviation is either fixed or recorded as a named limitation. Evidence: one fix (the loading skeleton literal, below); the touch-target misses and the design-doc drift are named in "Named limitations".

### Rules

- The capture tool comes from repo tooling (the `playwright` package and the e2e scripts). The choice is made in the story: `apps/frontend/e2e/goal-router-capture.e2e.mjs`, which attaches to a running dev server and never spawns one.
- The capture is saved inside the epic 48 pack. The repo-root `verification-artifacts/` folder is gitignored and is not used.

## Method

- Frontend: `npx vite --port 5173 --strictPort` (apps/frontend).
- Backend: `npm run db:test:run -- src/nest/main.ts` (apps/backend), so `DATABASE_URL` points at the test branch. The wrapper's guard result is the only target confirmation; no host or connection string was printed.
- Capture: `node apps/frontend/e2e/goal-router-capture.e2e.mjs` from the repo root, at 1280 x 800 and 375 x 812 (mobile emulation). The app-level crash-report consent banner is declined ("No thanks") before measuring, the privacy-preserving choice.
- Live data: the real `GET /api/v1/goal-router/preview` returned both loops (`standardHsk` and `fastCasual` non-null). States that need a null or an error payload are produced by a network stub (Playwright `route`), and the file name says so.

## State comparison (design doc vs capture)

| Design-doc state                                              | Reached in the capture | How                                                                                     | Files (1280 and 375 unless noted)                                 |
| ------------------------------------------------------------- | ---------------------- | --------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| default (step 4, complete draft)                              | yes                    | live endpoint, both loops                                                               | `step4-default-both-loops-live`                                   |
| loading (`aria-busy` skeleton section)                        | yes                    | response held at the network layer; rendered skeleton height 176 px at both widths      | `step4-loading-skeleton` (manifest `renderedHeightsPx`: 364, 176) |
| empty (per-slot `Empty`)                                      | yes, stubbed           | `fastCasual` set to null by a stub; the live backend no longer returns null (see drift) | `step4-empty-fast-casual-slot-stubbed`                            |
| empty (both slots null)                                       | yes, stubbed           | both slots null by a stub                                                               | `step4-empty-both-slots`                                          |
| error (`Alert` + "Try again")                                 | yes, stubbed           | `500 LOAD_FAILED` by a stub                                                             | `step4-error-try-again`                                           |
| edge (both loops, the design's "fast_casual null in Epic 35") | yes, live              | the live backend returns both loops; the design's edge row is stale                     | `step4-default-both-loops-live`                                   |
| guest (unauthenticated)                                       | yes                    | all captures run without a session (the only 4xx is the guest refresh probe, below)     | every file                                                        |
| default, disabled (step 1, no choice)                         | yes                    | Continue disabled before any choice                                                     | `step1-default-continue-disabled`                                 |
| hover                                                         | yes                    | pointer over step 2 Continue                                                            | `step2-continue-hover`                                            |
| focus-visible                                                 | yes                    | keyboard Tab until step 2 Continue is `document.activeElement`                          | `step2-continue-focus-visible`                                    |
| active                                                        | yes                    | pointer held down on step 2 Continue                                                    | `step2-continue-active`                                           |
| selected choices                                              | yes                    | step 1 certification (syllabus line) and step 3 handwriting                             | `step1-certification-selected`, `step3-handwriting-selected`      |

Not reached in this capture (named, not fabricated):

- **Handoff card** ("Save my choice", authenticated visitor with a matching device-local choice): needs a signed-in test account. The capture is unauthenticated, so this state is not captured.
- **Commit outcomes** (guest saved, registered confirmation, commit error): not in the design doc's state table. Not captured, because the commit writes to the test branch.

The capture set is 22 screenshots: 11 at 1280 and 11 at 375 (listed in `docs/epics/epic-48/evidence/48-11/states-manifest.json`). The run also writes `touch-targets-375.json` beside them.

## Design check: 44 x 44 CSS px at 375

Measured with `getBoundingClientRect` over `button, a[href], label, input, select, textarea, [role=radio|button|link]` on steps 1 to 4 (87 visible elements at 375; 10 visually hidden native radio inputs of 1 to 2 px are skipped because their wrapping `label` is the touch target). Full list: `docs/epics/epic-48/evidence/48-11/touch-targets-375.json`.

Result: **26 measurements below 44 x 44 across 8 unique elements** (the repeats are the same element on steps 1 to 4 and in the state variants):

| Selector (abridged, from `touch-targets-375.json`)                                                                                           | Size (CSS px) | Owner                           |
| -------------------------------------------------------------------------------------------------------------------------------------------- | ------------- | ------------------------------- |
| `header.app-top-bar > div.user-menu--guest > button.sp-btn.sp-btn-secondary` "Login"                                                         | 70.7 x 36     | app shell (outside the feature) |
| `header.app-top-bar > div.user-menu--guest > button.sp-btn.sp-btn-ghost` "Register"                                                          | 90.5 x 36     | app shell (outside the feature) |
| `fieldset.sp-radio-group--vertical > label.sp-radio-group__option` (x4: "Within 3 months", "3–6 months", "6–12 months", "No fixed timeline") | 221 x 39      | spine `RadioGroup`              |
| `a.sp-text-link` "Take the tone gate"                                                                                                        | 271 x 24      | spine `TextLink`                |
| `button.sp-btn.sp-btn-ghost` "Try again" (`PreviewStep` error state)                                                                         | 94.2 x 36     | spine `Button` control height   |

The primary `Continue` button is not in the list, so it measures at least 44 x 44.

## Fixes

- `GoalRouterPreviewStep.tsx`: the loading skeleton height was the literal `"176px"`. It now reads `calc(var(--space-2xl) * 4 + var(--space-md))` (4 x 40 + 16 = 176), the same expression pattern used by `CarryoverSummary` and `AudioFirstStateView`. Rendered height is 176 px at both widths (manifest). `design:lint` and the feature suite pass after the change.

## Named limitations

1. **Touch targets below 44 x 44 are spine-owned or app-shell dimensions, not goal-router defects.** The four spine-owned elements (radio rows at 39 px, the text link at 24 px, the ghost button at 36 px from `--sp-control-height`) and the two header buttons (36 px) cannot be enlarged from the feature without a local override, and a local override of a spine component is a fork (`agent-instructions.md`). Repo a11y floor (`a11y-floor.md`): general targets clear 24 x 24 CSS px (SC 2.5.8), and only the primary action is required to clear 44 px. The 44 px check in this story is stricter than that floor for non-primary controls. Flagged for the spine repo as a control-height and radio-row question (not filed in this story); not changed here.
2. **Design-doc drift (edge row).** `apps/frontend/src/features/goal-router/docs/design.md` says the backend returns `fastCasual: null` in Epic 35, and its edge state is "both loops via injected fixture". The live `GET /v1/goal-router/preview` now returns both loops. The design doc was not edited in this story (its owner is the design gate); it should be updated to say the per-slot empty is reachable only by stub.
3. **Console and network noise, not goal-router defects.** `POST /api/v1/auth/refresh` returns 400 for the unauthenticated visitor (10 occurrences, guest session probe). The 500 on `GET /api/v1/goal-router/preview` occurs only in the error-state stub.
4. **App-level consent banner.** The "Help improve PinyinPal" banner is declined in the capture, so it does not overlay the goal-router evidence. Its own layout was not reviewed here.
5. **Not captured:** handoff card and commit outcomes (see "State comparison").

## Verification

| Command                                                                                           | Result                                                                                                                            |
| ------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `node apps/frontend/e2e/goal-router-capture.e2e.mjs` (dev server 5173, backend via `db:test:run`) | `goal-router capture: 22 screenshots; touch targets measured 87, below 44x44: 26`; `goal-router capture: PASS`                    |
| `npm run design:lint`                                                                             | `design.md lint: 0 errors, 0 warnings, 0 infos (strict gate — 0 findings required)`                                               |
| `npx vitest run src/features/goal-router` (apps/frontend)                                         | `Test Files 9 passed (9)`, `Tests 66 passed (66)`                                                                                 |
| `npm run lint` (apps/frontend) and `npx eslint src/features/goal-router`                          | `0 errors, 32 warnings` repo-wide; the goal-router eslint run exits 0                                                             |
| `npx tsc -b` (apps/frontend)                                                                      | exit 0                                                                                                                            |
| `npm run design-audit`                                                                            | repo-wide `277 error(s), 409 warning(s)`, pre-existing and outside this story; 0 findings under `features/goal-router`            |
| `npx prettier --write` on the touched files                                                       | the capture script reformatted; the component was unchanged                                                                       |
| `npm test` (changed scope)                                                                        | exit 0; the output tail shows `packages/srs-core` `Tests 16 passed (16)`. The frontend goal-router suite was run separately above |

## Status

- Commits: see the final report (the fix and the capture land as separate commits on `epic-48-release-readiness`).
- Not done / limitations: the named limitations above. No AC is ticked on prose alone; each tick cites a file or a command output in this doc.
