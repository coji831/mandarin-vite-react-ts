---
purpose: "Story 42-7 — Explain FE slot: ExplainSlot component and hook in lesson and reading detail bodies, level-scaled, collapsed into Focus chrome"
status: planned
last-verified: 2026-12-20
type: story
---

# Story 42-7: Explain FE slot

**Status:** planned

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

| Command        | Result                                 |
| -------------- | -------------------------------------- |
| `npm run test` | <pass, or the key line of the failure> |

## Status

- Commits: <one line: what landed>
- Not done / limitations: <what was left, and where it went>
