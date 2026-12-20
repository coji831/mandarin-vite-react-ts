---
purpose: "Story 42-7 — Explain FE slot: ExplainSlot component and hook in lesson and reading detail bodies, level-scaled, collapsed into Focus chrome"
status: completed
last-verified: 2026-12-21
type: story
---

# Story 42-7: Explain FE slot

**Status:** completed

## Requirement

**As a** learner in a lesson or reading, **I want** an Explain disclosure inside the detail body, **so that** I can open a short explanation without leaving the task.

The slot is collapsed by default inside the Focus chrome; it is not an always-on card (A30).

### Acceptance criteria

- [ ] `ExplainSlot` and `useExplain` exist under the feature folder; state lives in the hook, not in `components/` (AC4).
- [ ] The disclosure is a spine `Button` with `aria-expanded` and `aria-controls`; no new spine component (AC4).
- [ ] Every state the live reader can reach renders: default, loading, error, offline, quota-exhausted, populated, plus the focus-visible and disabled states (AC4). Amended 2026-12-21 (README D12): empty and candidates are API and unit coverage, not visible UI states; truncated is unit-only (D13, 2026-12-21).
- [ ] Storybook covers the component surface; no page story is created.

### Precondition

- `ExplainSlot` is added to `.github/component-registry.json` before the build starts. The registry has no `ExplainSlot` entry today.

### Rules

- Every value reads `var(--token)`; spine imports at the call site from `@coji831/spine-react`.
- Review and quiz Focus surfaces do not render the slot (D5).

## Verification

| Command                                                                         | Result                                                                                            |
| ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `npm run build` (frontend typecheck and build)                                  | pass                                                                                              |
| `npm run lint`                                                                  | 0 errors (30 warnings, none in `features/explain`)                                                |
| `npm run lint:css --workspace=@mandarin/frontend`                               | 0 errors (6 warnings)                                                                             |
| `npm run format:check`                                                          | pass                                                                                              |
| `npx vitest run` in `apps/frontend` (features/explain, features/readers, pages) | pass (55 files, 513 tests; includes the quota_exhausted hook test and the reader slot mount test) |
| `npm run test-storybook --workspace=@mandarin/frontend`                         | pass (53 files, 223 tests; includes the ExplainSlotView story)                                    |
| `npm run check:registry-stories`                                                | pass                                                                                              |
| `npm run check:module-boundaries`                                               | pass                                                                                              |
| `npm run check:page-inventory`                                                  | pass (26 entries)                                                                                 |
| `npm run check:class-catalog`                                                   | pass (160 classes)                                                                                |
| `npm run check:closure`                                                         | pass (0 dangling)                                                                                 |
| `npm run design-audit:foundation`                                               | pass (0 page-anatomy findings)                                                                    |
| `npm run check:commit-message`                                                  | run after the commit lands (gate 21 reads history)                                                |
| Chromatic                                                                       | skipped by owner decision (the one gate left open; visual regression not run)                     |

Frontend-audit Part 1 on the mounted slot: reviewed in the reader body at the component and DOM level (the slot sits
in the existing `reading-view` body, collapsed by default, no page-scoped CSS, tokens only).

Live browser review (2026-12-20, HEAD `ceff9d70`, frontend on port 5174 because 5173 was held by another chat's server,
backend on 3001):

- Reader `/learn/readers/p_00001` loads seeded passages from `GET /api/v1/readers/passages` (200). Tapping a character
  selects a word; the slot mounts in the reader body and is collapsed by default (`Explain this` trigger, no panel).
- Keyboard: the trigger shows a solid 2px focus-visible outline with a 2px offset after Shift+Tab/Tab; Enter expands it.
- Expanded state: the request `POST /api/v1/assistant/explain` returned 500 `INTERNAL_ERROR` because the Gemini upstream
  answered 402 (prepaid credits depleted). The error panel ("Explanation unavailable", "Try again") renders inside the
  body. Slot height settled at 191 px on the first error frame and stayed there; no layout shift on the transition.
- Not verified live: the loading skeleton (the 500 returned within 260 ms), the populated state, empty, offline, quota
  and candidates states. Populated needs a working Gemini key and quota. Those states remain covered by the Storybook
  `ExplainSlotView` stories and the unit tests only.
- Console: no errors from the explain slot. Only the expected 400 from the unauthenticated `auth/refresh` call and a
  pre-navigation 404.
- No real visual defect was proven in the browser, so no CSS or component change was made.

Second live pass (2026-12-20, HEAD `3d278b07`, frontend on port 5174 started and stopped by this pass). The backend
could not bind 3001 (held by another node process, PID 35660), so the pass used that existing server; the pass started
no backend. Gemini now answers.

- Populated: verified. Tapping 我 selects the word and mounts the slot; expanding it calls `POST /api/v1/assistant/explain`
  (200). The body is Chinese only (L2). The report control is disabled with the sign-in hint. No truncated note appeared.
- Loading: verified. With the explain fetch delayed 3 s on 是, the block shows `aria-busy="true"`, a spinner
  (`role="status"`) and skeleton lines. Before the fix its slot was 130 px against 273 px once populated.
- Layout shift: **closed 2026-12-20.** The expanded panel now reserves a bounded region in every phase: its block size
  is `var(--sp-size-region-floor)` (spine `size.region-floor`, 320 px, read from the installed `@coji831/spine-tokens`
  `spine.css`). The markup adds the `min-h-0` and `overflow-y-auto` utilities, so a populated body longer than the
  region scrolls inside it. Measured on the reader for a selected word, slot section height (toggle plus panel):
  before, loading 130.39 px and populated 273.39 px (143 px shift on 是); after, loading 376.39 px and populated
  376.39 px on 是, and 376.39 px on 我 populated, so the shift is 0 px. The populated panel is `tabIndex=0` with
  `aria-label="Explanation"` only while populated: that is the one phase where it is a scroll container with no
  focusable child, and axe requires a focusable scroll region there. The focus ring is `--focus-ring` at
  `--width-focus`, on `:focus-visible`. The trade-off: the expanded slot is taller than the old populated body
  (the reserved 320 px is larger than the 217 px body of a short explanation). That is the cost of a fixed region.
  Not verified: populated text longer than the region (the internal scroll), and the Chromatic visual gate, skipped
  by owner decision.
- Focus-visible: verified. Shift+Tab onto the trigger gives `:focus-visible`, a solid 2px outline in
  `rgb(216, 164, 92)` with a 2px offset.
- Expanded state: `aria-expanded` toggles and the label reads "Hide explanation" when open.
- Console: no slot errors; one 400 resource error from the unauthenticated refresh call, as before.
- Empty (unknown word): not verified, no unknown-word fixture was tapped.
- Error: not verified in this pass. A fetch-level 500 simulation did not intercept the request. The earlier pass recorded
  the error panel from a real 402.
- Offline, quota-exhausted, candidates, truncated: not verified live; covered by the Storybook stories and unit tests only.
- Commits: none in this pass. No fix was made, so nothing was committed.

Third live pass (2026-12-20, frontend on port 5174 started and stopped by this pass; backend on 3001 left running,
PID 29128). State-by-state, with evidence:

- Populated: **yes** for 我 (w_00380). `w_00002` (爱好) is not in any passage body, so the reader cannot select it;
  the cached word used instead. Expanding (Enter on the trigger) gave `POST /assistant/explain` 200, a Chinese-only body,
  `Hide explanation`, and the report control disabled with the sign-in hint.
- Empty (unknown word): **not reachable** in the UI. Every tappable glyph resolves to a word id, and the failed lookup
  for 喜 ("Could not load this word") mounts no slot. No new request was made.
- Quota exhausted: **yes** for 生 (w_01900). One explain POST returned the quota state: "Explain limit reached",
  "Create an account to keep asking for explanations." No retry request followed. Cached words (我, 学, 是) still
  return populated bodies. No generation was triggered.
- Offline: **yes** for 是 (w_00337). The explain request was forced to a network error; the slot shows "You are
  offline", "Reconnect to load this explanation", and "Try again". One request, no auto-retry, no spinner left.
  Interception note: `apiClient` is axios (XHR), so a `window.fetch` override does not reach it. The pass overrode
  `XMLHttpRequest` for the explain URL only and restored it afterwards.
- Error (503): **yes** for 是. One 503 was returned on "Try again" and the slot shows "Explanation unavailable",
  "Something went wrong while preparing this explanation.", and "Try again". Same XHR shim, restored afterwards.
- Console: no slot errors (filtered for `xplain`: none).
- Unreachable today: generated, truncated, candidates (need a fresh generation; quota is spent). Empty needs a glyph
  with no word id, which the reader does not expose.
- Overlap defect (2026-12-20): CLOSED. With a word selected, the word popover's action row covered the `Explain this`
  trigger for pointer users. Before: `elementFromPoint` at the trigger centre (556, 490) returned the popover's
  pinyin and gloss block, not the trigger (trigger rect 488, 468, 138x44, on 我 / w_00380 at `/learn/readers/p_00001`).
  Fix: the slot now renders as the last block of the popover body, below the Save / View Details row
  (`WordPopover` takes an optional `explainSlot`; `ReadersPage` passes it; `ReadingView` no longer takes the prop).
  No z-index change. After: at the same tap, `elementFromPoint` at the trigger centre (573, 681; trigger rect 505, 659,
  138x44) returns the trigger button itself, and the trigger sits below View Details. Keyboard activation was already
  working and is unchanged.
- Live-state closure (epic close, 2026-12-20; evidence = the third live pass above):
  - Empty: CLOSED as unit and Storybook coverage only. Not reachable live: the reader exposes no tappable glyph without a word id, so no empty state renders in the UI.
  - Quota exhausted, populated, offline, error (503): CLOSED, verified live (third pass above).
  - Generated, truncated, candidates: CLOSED as unit and Storybook coverage only. Reason: each needs a fresh generation, and the 5/day AI-generation quota was spent today. Re-check item for the next quota window.
  - Live update (2026-12-21): generated is verified live (words `w_00007`, `w_00008`, `w_00009`, `status` `ok`, `source` `generated`, Chinese bodies) through a registered test account. Truncated is unit-tested only (the explain route does not reach the 512-token budget with the current prompts). Candidates is unit and Storybook only (the explain route takes an exact `contentId`; candidates come from the retrieval fallback for free-text queries, which the route does not expose). Owner decision still open: expose a free-text explain entry point, or accept candidates as a retrieval-only state.

## Status

**Status:** completed

- Commits: ExplainSlot registry row; explain service and `useExplain` hook (state in the hook, not `components/`); presentational `ExplainSlotView` with a story covering the state set; `ExplainSlot` container; optional `explainSlot` prop on `WordPopover` (rendered below the action row, 2026-12-20 overlap fix); tests for the hook, service and view, and the popover slot order.
- Not done / limitations:
  - **Live placement is the reader, for a selected word.** `ReadersPage` mounts `ExplainSlot` inside `WordPopover`, below the action row, with `kind` `word` and the word id from the word lookup, only while a word is selected. A passage is not an explain subject (the backend accepts `word` or `grammar` only), so the reader uses the selected word. No slot renders without a selected word.
  - **Lesson surface still absent.** No lesson detail body exists in this tree (no `lesson` feature or route), so the lesson half of D5 has no integration point. This stays open.
  - **Story states.** `check:registry-stories` accepts only a closed state list. The registry lists `default`, `loading`, `empty`, `error`, `disabled`, `edge`; the other design-note states (populated, offline, quota-exhausted, candidates, truncated, report-a-mistake-open) are named story exports. Hover and focus-visible are CSS pseudo-states, not exports.
  - **Live coverage scope (2026-12-21, README D12).** Empty is not a visible state (a tap always resolves to a word id). Candidates is retrieval-only in v1; a free-text explain entry is new scope and is not added. Truncated is unit-only (owner decision D13, 2026-12-21); gate 11 is PASS.
  - **Spine resolves.** `@coji831/spine-react` 0.10.0 is installed under `apps/frontend/node_modules`; the brief's "not installed" caveat does not hold for this checkout.
