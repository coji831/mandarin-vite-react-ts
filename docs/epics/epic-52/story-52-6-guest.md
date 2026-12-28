---
purpose: "Story 52-6: guest today and sample"
status: active
last-verified: 2026-12-28
type: story
---

# Story 52-6: Guest Today and sample

**Status:** planned

## Requirement

**As a** visitor, **I want** to try one word, **so that** I can judge the app before signing up.

### Acceptance criteria

- [ ] Guest Today offers the sample; after it, `today-guest-done` shows.
- [ ] The sample runs card, answer, sentence, summary and needs no account.

### Screens

| Screen                        | Frame                                      | Controls (variant · text → target)                              | States            | Value sources             |
| ----------------------------- | ------------------------------------------ | --------------------------------------------------------------- | ----------------- | ------------------------- |
| `today-guest`                 | title with Menu, line, card, buttons, tabs | primary · Try it; secondary · Create account, I have an account | default           | fixed text                |
| `guest-front`, `guest-answer` | Close, "Step 1 of 2", progress             | primary · Show answer; secondary · Skip this; Again, Good       | —                 | fixed word 茶, chá, tea   |
| `guest-read`                  | Close, "Step 2 of 2"                       | Show meaning; primary · Finish                                  | audio unavailable | fixed sentence            |
| `guest-summary`               | title, card, buttons                       | primary · Keep these: create account; secondary · Back to Today | —                 | the sample record         |
| `guest-error`                 | Close, title, notice                       | primary · Try again; secondary · Create account                 | error             | the sample failed to open |
| `today-guest-done`            | title with Menu, card, buttons, tabs       | primary · Create account; secondary · Sign in, Read something   | done              | the sample record         |

### Rules

- No request carries a guest rating.

## Verification

| Command             | Result  |
| ------------------- | ------- |
| `npm run test:full` | pending |

## Status

- Commits: —
- Not done / limitations: —
