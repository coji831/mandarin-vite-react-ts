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

| Command                                                   | Result                                                         |
| --------------------------------------------------------- | -------------------------------------------------------------- |
| `npm run format:check`                                    | pass                                                           |
| `npm run lint`                                            | 0 errors (30 warnings, none in `features/explain`)             |
| `npm run lint:css --workspace=@mandarin/frontend`         | 0 errors                                                       |
| `npm run build`                                           | pass                                                           |
| `npm test`                                                | pass (19 files, 129 tests)                                     |
| `npm run test-storybook --workspace=@mandarin/frontend`   | pass (53 files, 223 tests; includes the ExplainSlotView story) |
| `npx vitest run` in `apps/frontend` (explain, readers)    | pass (37 files, 380 tests)                                     |
| `npm run check:registry-stories`                          | pass                                                           |
| `npm run check:module-boundaries`                         | pass                                                           |
| `npm run check:page-inventory`                            | pass                                                           |
| `npm run check:class-catalog` and `npm run check:closure` | pass (0 dangling)                                              |
| `npm run design-audit:foundation`                         | pass (0 page-anatomy findings)                                 |

## Status

**Status:** completed

- Commits: ExplainSlot registry row; explain service and `useExplain` hook (state in the hook, not `components/`); presentational `ExplainSlotView` with a story covering the state set; `ExplainSlot` container; optional `explainSlot` prop on `ReadingView`; tests for the hook, service and view.
- Not done / limitations:
  - **No live placement yet.** `ReadersPage` does not pass `explainSlot`. The explain backend accepts only `kind` `word` or `grammar` (`apps/backend/src/modules/assistant/repositories/ExplainSubjectRepository.ts`), and a reading passage is not one of those subjects. Wiring needs a decision on which word or grammar subject a passage maps to.
  - **No lesson surface.** No lesson detail body exists in this tree (no `lesson` feature or route), so the lesson half of D5 has no integration point.
  - **Story states.** `check:registry-stories` accepts only a closed state list. The registry lists `default`, `loading`, `empty`, `error`, `disabled`, `edge`; the other design-note states (populated, offline, quota-exhausted, candidates, truncated, report-a-mistake-open) are named story exports. Hover and focus-visible are CSS pseudo-states, not exports.
  - **Spine resolves.** `@coji831/spine-react` 0.10.0 is installed under `apps/frontend/node_modules`; the brief's "not installed" caveat does not hold for this checkout.
