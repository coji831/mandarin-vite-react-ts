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

Depends on 51-3 (word sheet) and 51-6 (run core).

### Acceptance criteria

- [ ] Screens: `session-summary`, `session-new`, `session-new-answer`.
- [ ] "Answer saved" appears as a Toast, not inline text (Should, from the design note).
- [ ] Adding a new word opens the word sheet from 51-3 in the shared `Sheet`.

### Rules

- The summary reads activity totals only; Progress counts are epic 53.

## Verification

| Command              | Result                                  |
| -------------------- | --------------------------------------- |
| `npm run test:frontend` | Pending: filled at story close       |

## Status

- Commits: —
- Not done / limitations: none.
