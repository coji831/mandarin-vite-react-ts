---
purpose: "Story 51-5: Today loading, error, done and offline states"
status: active
last-verified: 2026-12-27
type: story
---

# Story 51-5: Today states

**Status:** planned

## Requirement

**As a** learner, **I want** Today to say clearly what it is doing, **so that** an empty, failed or offline day is not a blank page.

### Acceptance criteria

- [ ] `today-loading` shows a loading state using spine `Spinner` or `Skeleton`; every control shows its loading state.
- [ ] `today-error` shows an error with a retry `Button` `secondary`; the `h1` is present.
- [ ] `today-done` shows when no items are due (the empty case) with the wireframe copy.
- [ ] `today-offline` shows a read-only notice in the wireframe copy and queues nothing (open question 3).

### Rules

- Every control lists its states: default, hover, focus-visible, active, disabled, loading, empty, error.

## Verification

| Command              | Result                                  |
| -------------------- | --------------------------------------- |
| `npm run test:frontend` | Pending: filled at story close       |

## Status

- Commits: —
- Not done / limitations: `today-resume` is 51-9.
