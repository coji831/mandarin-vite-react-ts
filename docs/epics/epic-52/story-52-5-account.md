---
purpose: "Story 52-5: create account and sign in"
status: active
last-verified: 2026-12-28
type: story
---

# Story 52-5: Create account and sign in

**Status:** planned

## Requirement

**As a** visitor, **I want** to create an account or sign in, **so that** my work is kept.

### Acceptance criteria

- [ ] A new account opens `/start`; sign in returns to where it came from.
- [ ] A wrong password, a taken email and too many tries each show a notice and keep the typed email.

### Screens

| Screen                 | Frame                                     | Controls (variant · text → target)                                                                                                     | States                | Value sources                   |
| ---------------------- | ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- | --------------------- | ------------------------------- |
| `register`             | Close and title on one row, form, buttons | Close -> `/`; fields Email, Password, Confirm password, Display name (optional); primary · Create account; secondary · Sign in instead | loading, field errors | password rule of the built form |
| `register-error`       | as `register` with a notice               | same                                                                                                                                   | error                 | server answer                   |
| `login`, `login-error` | Close and title, form, buttons            | Email, Password; primary · Sign in; secondary · Create account                                                                         | loading, error        | server answer                   |

### Rules

- The existing auth service and its rate limit are unchanged.

## Verification

| Command             | Result  |
| ------------------- | ------- |
| `npm run test:full` | pending |

## Status

- Commits: —
- Not done / limitations: —
