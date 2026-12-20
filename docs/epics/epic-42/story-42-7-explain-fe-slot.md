---
purpose: "Story 42-7 — Explain FE slot: ExplainSlot component and hook in lesson and reading detail bodies, level-scaled, collapsed into Focus chrome"
status: completed
last-verified: 2026-12-20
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
- [ ] Every state in the design note renders: default, loading, empty, error, offline, quota-exhausted, candidates, truncated, report-a-mistake-open, plus the focus-visible and disabled states (AC4).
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
in the existing `reading-view` body, collapsed by default, no page-scoped CSS, tokens only). A live browser pass was not
run: no dev servers were up and the reader needs the backend with a seeded passage. The review found no real defects.

## Status

**Status:** completed

- Commits: ExplainSlot registry row; explain service and `useExplain` hook (state in the hook, not `components/`); presentational `ExplainSlotView` with a story covering the state set; `ExplainSlot` container; optional `explainSlot` prop on `ReadingView`; tests for the hook, service and view.
- Not done / limitations:
  - **Live placement is the reader, for a selected word.** `ReadersPage` mounts `ExplainSlot` in the reader body with `kind` `word` and the word id from the word lookup, only while a word is selected. A passage is not an explain subject (the backend accepts `word` or `grammar` only), so the reader uses the selected word. No slot renders without a selected word.
  - **Lesson surface still absent.** No lesson detail body exists in this tree (no `lesson` feature or route), so the lesson half of D5 has no integration point. This stays open.
  - **Story states.** `check:registry-stories` accepts only a closed state list. The registry lists `default`, `loading`, `empty`, `error`, `disabled`, `edge`; the other design-note states (populated, offline, quota-exhausted, candidates, truncated, report-a-mistake-open) are named story exports. Hover and focus-visible are CSS pseudo-states, not exports.
  - **Spine resolves.** `@coji831/spine-react` 0.10.0 is installed under `apps/frontend/node_modules`; the brief's "not installed" caveat does not hold for this checkout.
