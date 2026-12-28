---
purpose: "Story 52-8: screen check"
status: active
last-verified: 2026-12-28
type: story
---

# Story 52-8: Screen check

**Status:** planned

## Requirement

**As a** builder, **I want** the screen check to cover epic 52, **so that** a missing frame fails.

### Acceptance criteria

- [ ] `EPIC` is 52 and all 21 ids; the two new Menu entries lose their `deferred` mark are listed; each compares its text.
- [ ] Its fake data uses the shared types' field names.

### Rules

- Every wireframe difference in the check names an epic, a spine issue or the owner's sign-off.

## Verification

| Command                                                       | Result                                                                                                      |
| ------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `npx prettier --write e2e/screens.e2e.mjs` (in apps/frontend) | pass (unchanged after the edits)                                                                            |
| `npx eslint e2e/screens.e2e.mjs` (in apps/frontend)           | pass: exit 0, no output                                                                                     |
| `node --check apps/frontend/e2e/screens.e2e.mjs`              | pass                                                                                                        |
| `npm run e2e:screens` (EPIC 52)                               | not run: the script has no filter and runs every screen at three viewports (owner rule: scoped checks only) |
| vitest                                                        | not run: no unit test was added                                                                             |

## Status

- Commits: —
- Landed: `EPIC` is 52; the two Menu entries (Learning goal, Listening practice) lose their deferred mark; `today-guest`
  loses its rebuiltIn mark; the session-summary account button has a signedOff note (2026-12-28, owner decision);
  entries for 18 of the 21 ids: `start`, `tone-error`, `start-savefail`, `tone-intro`, `tone-intro-2`, `tone`,
  `tone-checked`, `tone-2`, `today-guest`, `today-guest-done`, `today-nofocus`, `today-tone-reminder`, `guest-front`,
  `guest-answer`, `guest-read`, `guest-summary`, `register`, `login`. The stubs reach the 9 added this session: null
  first-run focus skip, focus save failure, first-run skip records, the 20 drills (listening states only, `tone-error`
  keeps them unavailable), a finished guest sample record. The 20 drills are fakes of the `ToneGateDrill` fields.
- Not done / limitations: 3 of the 21 ids have no entry: `today-carry-failed`, `register-error`, `login-error`. Stubs for
  them exist (a carry record with `userId`, a 409 `USER_EXISTS` for register, a 401 `INVALID_CREDENTIALS` for login, and
  form fill and submit steps), but no entry is added: the built wording differs from the frame, and no epic, spine
  issue or owner sign-off records it. `today-carry-failed`: built "We could not save your sample to your account. It is
  kept on this device." (`CARRY_FAILED_TITLE`) vs frame "Your sample was not moved to your account. It is still on this
  device."; `register-error`: built "An account with this email already exists." vs frame "That email already has an
  account."; `login-error`: built "Wrong email or password." vs frame "That email and password do not match.".
- Existing entries that disagree with the built copy, by reading the code (not run): `register` and `login` expect the
  headings and buttons "Create account" and "Sign in" and a Close control; the built forms show "Create Account" with a
  "Register" button, and "Login" with a "Login" button, with no Close control. These two entries likely fail until the
  owner decides which wording wins. The rule (each difference names an epic, spine issue or sign-off) is not met for them.
- Not verified: no `e2e:screens` run, so no entry has been run; no visual verification was performed. Whether the
  listening pages show the header Menu is assumed from the wizard shell and not checked.
- AC 1 is not met (3 ids missing; the copy differences above). AC 2 is not met: the e2e file is plain `.mjs` and is not
  type-checked; no shared type exists for drills (the fakes follow the frontend `ToneGateDrill` mirror of the server DTO),
  and the existing fakes are untyped. No AC ticked; the story stays planned and README row 52-8 stays planned.
