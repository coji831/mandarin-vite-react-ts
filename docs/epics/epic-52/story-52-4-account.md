---
purpose: "Story 52-4: create account and sign in"
status: active
last-verified: 2026-12-28
type: story
---

# Story 52-4: Create account and sign in

**Status:** completed

## Requirement

**As a** visitor, **I want** to create an account or sign in, **so that** my work is kept.

### Acceptance criteria

- [x] A new account opens `/start` whatever page it came from; sign in returns to where it came from.
- [x] A wrong password, a taken email and too many tries each show a notice and keep the typed email.

### Screens

| Screen                 | Frame                                     | Controls (variant · text → target)                                                                                                     | States                | Value sources                                            |
| ---------------------- | ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- | --------------------- | -------------------------------------------------------- |
| `register`             | Close and title on one row, form, buttons | Close -> `/`; fields Email, Password, Confirm password, Display name (optional); primary · Create account; secondary · Sign in instead | loading, field errors | password rule; field errors use the built form's wording |
| `register-error`       | as `register` with a notice               | same                                                                                                                                   | error                 | server answer                                            |
| `login`, `login-error` | Close and title, form, buttons            | Email, Password; primary · Sign in; secondary · Create account                                                                         | loading, error        | server answer                                            |

### Rules

- The notice comes from the server's `code` (`USER_EXISTS`, `INVALID_CREDENTIALS`) or status 429. `AuthContext` reads
  `error.error` today, which the server never sends, so it changes; the server and its rate limit do not.

## Verification

| Command                                                                             | Result                                                |
| ----------------------------------------------------------------------------------- | ----------------------------------------------------- |
| `npm run test:full`                                                                 | pass: 374 + 340 + 1 files, 3788 + 2703 + 16 tests     |
| `npm run test-storybook --workspace=@mandarin/frontend`                             | pass: 69 files, 299 tests                             |
| `npm run check`                                                                     | pass: 13 of 13 gates                                  |
| `npm run build` (frontend type-check and build)                                     | pass                                                  |
| `npm run typecheck --workspace=@mandarin/backend`                                   | pass                                                  |
| `npm run lint`                                                                      | 0 errors, 34 warnings (none new in the touched files) |
| `npm run design-audit:foundation`                                                   | pass                                                  |
| `npm run check:registry-stories`, `check:module-boundaries`, `check:page-inventory` | pass                                                  |

## Status

- **Status:** completed. Create account and sign in use the server's error code and the 429 notice; a new account
  opens `/start`; the Menu adds the learning goal and listening practice entries for signed-in users.
- Commits: —
- Not done / limitations: none against the ACs. The six backend eslint errors named in the brief did not appear in this run (`npm run lint` reports 0 errors).
