---
purpose: "Story 52-8: screen check"
status: active
last-verified: 2026-12-28
type: story
---

# Story 52-8: Screen check

**Status:** completed

## Requirement

**As a** builder, **I want** the screen check to cover epic 52, **so that** a missing frame fails.

### Acceptance criteria

- [ ] `EPIC` is 52 and all 21 ids; the two new Menu entries lose their `deferred` mark are listed; each compares its text.
- [ ] Its fake data uses the shared types' field names.

### Rules

- Every wireframe difference in the check names an epic, a spine issue or the owner's sign-off.

## Verification

| Command                                                                                                   | Result                                                                                                      |
| --------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `npx prettier --write` on the touched files (in apps/frontend)                                            | pass                                                                                                        |
| `npx eslint` on the touched files (in apps/frontend)                                                      | pass: exit 0, no output                                                                                     |
| `node --check apps/frontend/e2e/screens.e2e.mjs`                                                          | pass                                                                                                        |
| `npm run e2e:screens` (EPIC 52)                                                                           | not run: the script has no filter and runs every screen at three viewports (owner rule: scoped checks only) |
| vitest, `src/features/auth`, `TodayCarryNotice.test.tsx`, `src/pages/__tests__` (scoped)                  | pass: 17 files, 75 tests                                                                                    |
| vitest, scoped to `LoginForm`, `RegisterForm`, `LoginPage`, `RegisterPage` tests (after the label change) | pass: 4 files, 22 tests                                                                                     |
| `npx prettier --write` and `npx eslint` on the label-change files (in apps/frontend)                      | pass: no output                                                                                             |
| `node --check apps/frontend/e2e/screens.e2e.mjs` (after the label change)                                 | pass                                                                                                        |

## Status

- Commits: —
- Landed: `EPIC` is 52; the two Menu entries (Learning goal, Listening practice) lose their deferred mark; `today-guest`
  loses its rebuiltIn mark; the session-summary account button has a signedOff note (2026-12-28, owner decision);
  entries for 21 of the 21 ids. The stubs reach the 9 added this session: null first-run focus skip, focus save
  failure, first-run skip records, the 20 drills (listening states only, `tone-error` keeps them unavailable), a
  finished guest sample record. The 20 drills are fakes of the `ToneGateDrill` fields.
- Copy aligned to the wireframe (owner decision, 2026-12-28, "wireframe wins"): `today-carry-failed` notice "Your sample
  was not moved to your account. It is still on this device."; `register-error` "That email already has an account.";
  `login-error` "That email and password do not match."; the 429 notice is unchanged. Create account and sign in show
  the frame headings and primary labels ("Create account", "Sign in"), and draw the Close control on the title row
  (Close goes to `/`, per Story 52-4).
- Labels aligned to the wireframe (owner decision, "the WIREFRAME wording wins for the remaining register and login
  labels"): register secondary link "Login" -> "Sign in instead"; login secondary link "Register" -> "Create account";
  field labels "Confirm Password" -> "Confirm password" and "Display Name (Optional)" -> "Display name (optional)".
  The `register-error` entry's `fill` key follows the new label. Unit tests cover the new wording.
- Not done / limitations: the e2e check has not been run for these entries (owner rule: scoped checks only), so it is
  not confirmed that the register and login entries now pass the text comparison. The login secondary is a link with
  the sentence "Don't have an account?" in front of it; the frame shows only the button, so that prose is a remaining
  difference the owner has not classed. The `register-error` and `login-error` entries fill and submit the form, so
  the stubs answer the refused request.
- Not verified: no `e2e:screens` run, so no entry has been run; no visual verification was performed. Whether the
  listening pages show the header Menu is assumed from the wizard shell and not checked.
- AC 1 is not ticked: the label differences are aligned in code, but the entries have not been run through
  `e2e:screens`, so the text comparison is unverified. AC 2 is not met: the e2e file
  is plain `.mjs` and is not type-checked; no shared type exists for drills (the fakes follow the frontend
  `ToneGateDrill` mirror of the server DTO), and the existing fakes are untyped. No AC ticked; the story stays planned
  and README row 52-8 stays planned.
