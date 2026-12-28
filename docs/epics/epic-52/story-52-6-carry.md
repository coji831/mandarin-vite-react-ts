---
purpose: "Story 52-6: carry the sample into the account"
status: active
last-verified: 2026-12-28
type: story
---

# Story 52-6: Carry the sample into the account

**Status:** planned

## Requirement

**As a** visitor who signs up, **I want** my sample kept, **so that** it was not wasted.

### Acceptance criteria

- [ ] Sign up marks the sample record with the new user id and saves its rating before `/start` opens.
- [ ] The guest focus is saved only when the guest chose one, and only at that first attempt.
- [ ] A failure shows `today-carry-failed`; Try again resends the rating only; the record is cleared on success.

### Screens

| Screen               | Frame                                   | Controls (variant · text → target)     | States | Value sources     |
| -------------------- | --------------------------------------- | -------------------------------------- | ------ | ----------------- |
| `today-carry-failed` | Today with a notice above the plan card | secondary · Try again; primary · Start | error  | the sample record |

### Rules

- A sample with no rating (skipped card) sends nothing and is cleared.
- The word id comes from the word lookup, never a fixed id.
- The body is `{ itemType: "word", itemId, rating, skillDimension: "digital_recognition" }`, so the run does not offer
  茶 as new.
- The notice and the resend happen only for the user id on the record. `readGuestFocus()` answers `everyday` when
  nothing was stored, so the carry checks that the key exists.
- Signing in to an existing account carries nothing.

## Verification

| Command             | Result  |
| ------------------- | ------- |
| `npm run test:full` | pending |

## Status

- Commits: —
- Not done / limitations: —
