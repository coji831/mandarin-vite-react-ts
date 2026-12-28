---
purpose: "Story 52-7: carry the sample into the account"
status: active
last-verified: 2026-12-28
type: story
---

# Story 52-7: Carry the sample into the account

**Status:** planned

## Requirement

**As a** visitor who signs up, **I want** my sample kept, **so that** it was not wasted.

### Acceptance criteria

- [ ] After sign up, the sample rating and the guest focus are saved to the account, once.
- [ ] A failure shows `today-carry-failed`; Try again resends; the record is cleared only on success.

### Screens

| Screen               | Frame                                   | Controls (variant · text → target)     | States | Value sources     |
| -------------------- | --------------------------------------- | -------------------------------------- | ------ | ----------------- |
| `today-carry-failed` | Today with a notice above the plan card | secondary · Try again; primary · Start | error  | the sample record |

### Rules

- The word id comes from the word lookup, never a fixed id.
- Signing in to an existing account carries nothing.

## Verification

| Command             | Result  |
| ------------------- | ------- |
| `npm run test:full` | pending |

## Status

- Commits: —
- Not done / limitations: —
