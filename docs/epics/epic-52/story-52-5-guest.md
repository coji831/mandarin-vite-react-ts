---
purpose: "Story 52-5: guest today and sample"
status: active
last-verified: 2026-12-28
type: story
---

# Story 52-5: Guest Today and sample

**Status:** completed

## Requirement

**As a** visitor, **I want** to try one word, **so that** I can judge the app before signing up.

### Acceptance criteria

- [x] Guest Today offers the sample; after it, `today-guest-done` shows.
- [x] The sample runs card, answer, sentence, summary and needs no account.
- [x] Skip this on the card opens the sentence with no rating; Close part way returns to guest Today and keeps nothing.

### Screens

| Screen                        | Frame                                      | Controls (variant · text → target)                              | States  | Value sources           |
| ----------------------------- | ------------------------------------------ | --------------------------------------------------------------- | ------- | ----------------------- |
| `today-guest`                 | title with Menu, line, card, buttons, tabs | primary · Try it; secondary · Create account, I have an account | default | fixed text              |
| `guest-front`, `guest-answer` | Close, "Step 1 of 2", progress             | primary · Show answer; secondary · Skip this; Again, Good       | —       | fixed word 茶, chá, tea |
| `guest-read`                  | Close, "Step 2 of 2"                       | Show meaning; primary · Finish                                  | default | fixed sentence          |
| `guest-summary`               | title, card, buttons                       | primary · Keep these: create account; secondary · Back to Today | —       | the sample record       |
| `today-guest-done`            | title with Menu, card, buttons, tabs       | primary · Create account; secondary · Sign in, Read something   | done    | the sample record       |

### Rules

- No request carries a guest rating.
- The sample is fixed text and calls no API, so it has no load error.

## Verification

| Command                                                                             | Result                                                                               |
| ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `npm run test:full`                                                                 | pass: 374/374 files, 342/342 files, 1/1 file (3788 and 2723 tests; exit 0)           |
| `npm run check`                                                                     | pass: 13 of 13 gates (doc links, spine canary, design parity, closure, env template) |
| `npm run build`                                                                     | pass (frontend workspace, type-check included)                                       |
| `npm run lint`                                                                      | pass: 0 errors, 34 pre-existing warnings                                             |
| `npm run design-audit`                                                              | no findings in the touched files beyond advisory warnings                            |
| `npm run check:registry-stories`, `check:module-boundaries`, `check:page-inventory` | pass                                                                                 |

## Status

- Commits: —
- Landed: guest Today and the one-word sample; `DashboardGuest` removed.
- Not done / limitations: `screens.e2e.mjs` still marks the guest frames as built in 52 (story 52-8). The carry step is
  story 52-6.
