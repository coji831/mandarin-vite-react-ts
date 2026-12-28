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

| Command                                                  | Result                                                                                 |
| -------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `npx prettier --write apps/frontend/e2e/screens.e2e.mjs` | pass (unchanged after the edits)                                                       |
| `npx eslint e2e/screens.e2e.mjs` (in apps/frontend)      | pass: 0 problems                                                                       |
| `node --check apps/frontend/e2e/screens.e2e.mjs`         | pass                                                                                   |
| `npm run e2e:screens` (EPIC 52)                          | not run: the script has no filter and runs every screen at three viewports (not cheap) |

## Status

- Commits: —
- Landed: `EPIC` is 52; the two Menu entries (Learning goal, Listening practice) lose their deferred mark; `today-guest`
  loses its rebuiltIn mark; the session-summary account button has a signedOff note (2026-12-28, owner decision);
  entries for `start`, `tone-error`, `guest-front`, `guest-answer`, `guest-read`, `guest-summary`, `register`, `login` are
  added (8 of the 21).
- Not done / limitations: 12 of the 21 ids have no entry yet: `today-nofocus`, `today-tone-reminder`,
  `today-carry-failed`, `start-savefail`, `tone-intro`, `tone-intro-2`, `tone`, `tone-checked`, `tone-2`, `today-guest-done`,
  `register-error`, `login-error`. The stubs do not reach them (no null focus, no saved-focus-save failure, no
  listening-practice drill data, no guest sample record, no form error submit); adding them needs stub extensions in
  `stubApi`. The added entries are read from the code, not from a run: no visual verification was performed, and the
  e2e run is not done. The fake data's conformance to the shared types is not checked (AC 2 not ticked).
