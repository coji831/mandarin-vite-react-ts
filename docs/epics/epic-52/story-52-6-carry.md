---
purpose: "Story 52-6: carry the sample into the account"
status: active
last-verified: 2026-12-28
type: story
---

# Story 52-6: Carry the sample into the account

**Status:** completed

## Requirement

**As a** visitor who signs up, **I want** my sample kept, **so that** it was not wasted.

### Acceptance criteria

- [x] Sign up marks the sample record with the new user id and saves its rating before `/start` opens.
- [x] The guest focus is saved only when the guest chose one, and only at that first attempt.
- [x] A failure shows `today-carry-failed`; Try again resends the rating only; the record is cleared on success.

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

| Command                                                        | Result                                                                                   |
| -------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `npm run test:full`                                            | pass; all suites green (frontend 344 files, 2744 tests)                                  |
| `npm run build`                                                | pass (`tsc -b` and `vite build`)                                                         |
| `npm run check`                                                | pass; 13 of 13 gates                                                                     |
| `npm run design-audit:foundation`                              | pass; 0 page-anatomy findings                                                            |
| `npm run design-audit`                                         | no finding in the files this story touches; the remaining findings predate the story     |
| `npm run lint`                                                 | frontend 0 errors; 6 errors in backend controllers and modules this story does not touch |
| focused suites (first-visit, today, focus, auth, RegisterPage) | pass; 30 files, 168 tests                                                                |

## Status

- Commits: —
- Not done / limitations: the create-account ordering (carry before `/start`) is covered by the service tests and
  by the page code path, not by a dedicated RegisterPage test. Backend lint errors predate this story.
