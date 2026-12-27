---
purpose: "Story 51-8: session summary and new-word screens"
status: active
last-verified: 2026-12-27
type: story
---

# Story 51-8: Summary and new words

**Status:** planned

## Requirement

**As a** learner, **I want** a summary when the run ends and to add new words, **so that** I know what I did and what comes next.

Depends on 51-6 (run core).

### Acceptance criteria

- [ ] Screens: `session-summary`, `session-new`, `session-new-answer`.
- [ ] Summary: "Session done", the run counts and next review, "One more short round" (secondary), "Back to Today"
      (primary).
- [ ] A new word shows "New word · N left at HSK 1", then the same front and answer controls as a review.

### Rules

- The summary reads activity totals only; Progress counts are epic 53.

## Verification

| Command             | Result                         |
| ------------------- | ------------------------------ |
| `npm run test:full` | Pending: filled at story close |

## Status

- Commits: —
- Not done / limitations: the guest's account button is 52.
