---
purpose: "Story 51-7: the write step of the session"
status: active
last-verified: 2026-12-27
type: story
---

# Story 51-7: Write step

**Status:** planned

## Requirement

**As a** learner, **I want** a write step inside today's session, **so that** I practise writing the characters I am learning.

### Acceptance criteria

- [ ] Screens: `session-write` and `session-write-result`.
- [ ] The ink canvas is a spine gap (no spine component). Workaround: `Textarea`, pending owner question 6.
- [ ] The result screen shows the verdict with `Button` primary for Next.

### Rules

- If owner question 6 answers "ship without the canvas", the write step shows the `Textarea` form only and the
  Progress count is still recorded.

## Verification

| Command              | Result                                  |
| -------------------- | --------------------------------------- |
| `npm run test:frontend` | Pending: filled at story close       |

## Status

- Commits: —
- Not done / limitations: the canvas waits on spine or owner decision.
