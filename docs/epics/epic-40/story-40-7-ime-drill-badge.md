---
purpose: "Story 40-7 — Pinyin-IME drill, pinned 0% Handwriting badge and readiness indicator (frontend)"
status: completed
last-verified: 2026-12-20
type: story
---

# Story 40-7: IME drill and 0% Handwriting badge

**Status:** completed

## Requirement

**As a** Fast Casual learner, **I want** to pick the right character from Pinyin candidates and see that this track has no handwriting, **so that** I build the input skill WeChat and search actually use.

### Acceptance criteria

- [x] The IME drill shows a Pinyin prompt and candidates as `Chip` (interactive, `active` sets `aria-pressed`). Only the correct candidate is accepted: the server returns `is_correct` and a correct pick locks the drill.
- [x] Feedback is text in an `aria-live="polite"` region, not colour alone.
- [x] There is no handwriting input on this track.
- [x] A pinned "0% Handwriting" `Badge` renders on the Fast Casual reader surfaces beside `ReaderCoachmark` (`apps/frontend/src/features/readers/components/ReaderCoachmark.tsx`). A component test asserts it (`ReadingView.test.tsx`), and the page test asserts the Fast Casual gate (`ReadersPagePivot.test.tsx`).
- [x] The badge is hidden for guest and for a learner with no PhaseGate (track null): the page passes it only when `pivot.status.track === "fast_casual"`.
- [x] The readiness indicator is a `Badge` plus one sentence naming the measured signals, on the reports archetype (`/learn/foundations/reference`, the only routed `reports` page).
- [x] Styles use `var(--token)` only. The disabled hint uses `text-muted` (`var(--ink-quiet)`); the disabled Chip and Button use spine's disabled rendering, not a local opacity.

### Rules

- The candidate picker is a `Chip` stopgap. A proper candidate-list component is a spine change request, not a local component.
- Components import from `@coji831/spine-react` at the call site, not through `src/shared/components/index.tsx`.
- Readiness is never a score: no `Progress`. A null `dependencyRatio` shows the Empty state, never 0%. Readiness never blocks the pivot.

### Carry-forward (from Story 40-5, recorded here)

- **Tokens-opened and wrong-candidate sources are not recorded server-side.** `dependencyRatio` is therefore always `null` and `homophoneClusters` is always `0`. The readiness line shows the honest Empty state ("No reveal or IME data yet") for every learner. No client-side numbers are invented. Closing this needs an owner decision on the source (an Epic 32 seam, as recorded in Story 40-5).

## Verification

| Command                                           | Result                                                                                                                                                                                                                                        |
| ------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run test:full` (apps/frontend)               | pass: 244 files, 1905 tests (rerun after the final refactor; includes ImeDrill, PivotReadiness, useImeDrill, imeDrillService, pivotStatusService cache, usePivotStatus, ReadingView badge, ReadersPagePivot gating, FoundationsReferencePage) |
| `npm test` (changed scope, all workspaces)        | pass: frontend 25 files / 189 tests; shared-constants 10 files / 99 tests; shared-utils 3 files / 82 tests                                                                                                                                    |
| `npm run build`                                   | pass (tsc -b and vite build; chunk-size warning is pre-existing)                                                                                                                                                                              |
| `npm run format:check`                            | pass: all matched files use Prettier code style (includes the 40-5 doc, formatted in this story)                                                                                                                                              |
| `npm run lint`                                    | pass: 0 errors, 30 warnings. None in the files this story added. Touched-file warnings: `ReadersPage.tsx` unused `Box` import (already unused at HEAD, left as is)                                                                            |
| `npm run lint:css --workspace=@mandarin/frontend` | pass: 0 errors, 6 warnings, all in files this story did not touch (no CSS file was edited)                                                                                                                                                    |
| `npm run design-audit`                            | 276 errors repo-wide, identical to the pre-story baseline; none reported in the files this story added. Advisory gap-rhythm warnings on the new drill and readiness files were fixed (section gap `gap-md`)                                   |
| `npm run check:commit-message` (gate 21)          | run after the commit lands                                                                                                                                                                                                                    |

Known flake: `AuthContext.phaseGateEviction` did not fail in either full frontend run in this story.

## Status

- **Status:** completed. The drill, the Fast Casual badge and the readiness line are in place, each with tests above.
- Commits: the story commit on branch `epic-40-rolling-lag-pivot`, subject `feat(epic-40): add ime drill, handwriting badge and readiness line`.
- What landed:
  - `ImeDrill` (`features/readers/components/ImeDrill.tsx`) with `useImeDrill` and `imeDrillService`. It fetches candidates from `GET /v1/characters/:glyph/homophones` (the character plus its homophones under the first reading) and checks each pick with `POST /v1/study/typing/verify`. The drill is shown only on the Fast Casual track, on the first single Han character of the passage.
  - `ReadingView` takes `showHandwritingBadge` (the "0% Handwriting" Badge beside the coachmark) and `imeDrillGlyph`. `ReadersPage` sets both from the server track.
  - `PivotReadiness` (`features/readers/components/PivotReadiness.tsx`) on `FoundationsReferencePage`: loading `Skeleton`, error with a secondary Retry, Empty for a null ratio, and one sentence from `formatReadinessSentence` (`features/readers/utils/readinessSentence.ts`).
  - `usePivotStatus` exposes `status` (ready only) and `lastKnown` (error only). `pivotStatusService` keeps the last successful status in memory for the offline view.
- Not done / limitations:
  - **Carry-forward above:** readiness signals are always empty until a source is recorded.
  - **Candidate picker is the `Chip` stopgap.** A spine change request for a candidate-list component is still to be raised.
  - **Drill scope:** the drill uses the first reading of the first single Han character in the passage. A character with fewer than two candidates shows the Empty state instead of a drill.
  - **Offline cache is per page session.** A reload while offline shows the error state with Retry; nothing is persisted, so one learner's last status is not kept for another on a shared device.
  - **No Storybook story** was added for `ImeDrill` or `PivotReadiness`. Both are feature components (not in the shared registry, so `check:registry-stories` does not cover them). The state set is covered by the component tests instead.
  - **Readiness placement:** `/learn/foundations/reference` is the only routed reports-archetype page. No dedicated readiness route exists.
  - Each Check press writes one SRS rating on `digital_recognition` server-side, so repeated wrong picks add repeated `again` ratings. This follows the Story 40-3 contract.
