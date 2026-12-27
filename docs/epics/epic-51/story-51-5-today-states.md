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

- [ ] `today-loading`: the "Loading your session" notice over spine `Skeleton` blocks.
- [ ] `today-error`: the notice with a primary "Try again", then "Read something" (secondary); the `h1` is present.
- [ ] `today-done`: "Done for today" with the run counts, "Read something" and "Practise speaking" (both secondary).
- [ ] `today-offline`: the wireframe notice ("Answers are kept on this device and sent later") above the plan card and
      Start. Ratings that cannot be sent go to `ratingOutbox`.

### Rules

- Every control lists its states: default, hover, focus-visible, active, disabled, loading, empty, error.

## Verification

| Command             | Result                         |
| ------------------- | ------------------------------ |
| `npm run test:full` | Pending: filled at story close |

## Status

- Commits: —
- Not done / limitations: `today-resume` is 51-9.
