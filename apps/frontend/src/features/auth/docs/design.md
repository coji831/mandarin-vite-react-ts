---
purpose: Design spec for login/register pages and JWT token-based authentication UI
status: active
last-verified: 2026-07-20
type: design
---

# Feature: Auth — Design Spec

**Last Updated:** 2026-07-20
**Status:** Reviewed

---

## Figma Reference

- **File:** (not yet linked — add Figma file URL here)
- **Frame:** Login / Register

---

## Layout

Two standalone pages accessed from header navigation:

| Route            | Page                 | Purpose                |
| ---------------- | -------------------- | ---------------------- |
| `/auth/login`    | `LoginPage`          | User login form        |
| `/auth/register` | `RegisterPage`       | User registration form |
| `/auth`          | (redirects to login) | Auth root              |

Both pages are centered-card layouts with a clean, minimal design.

---

## Components

| Component        | Source                     | Notes                                                      |
| ---------------- | -------------------------- | ---------------------------------------------------------- |
| `LoginForm`      | Custom in `components/`    | Email + password fields, submit, "Create account"          |
| `RegisterForm`   | Custom in `components/`    | Email + password + display name, submit, "Sign in instead" |
| `ProtectedRoute` | Custom in `components/`    | Route guard — redirects to login if unauthenticated        |
| `Button`         | `shared/components/Button` | Submit button (variant="primary")                          |
| `Input`          | `shared/components/Input`  | Email, password, display name inputs                       |

### States per form

| State       | Handling                                                                                                                                                                                   |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Default** | Empty form with email/password fields                                                                                                                                                      |
| **Loading** | Submit button shows spinner (`loading` prop), fields disabled                                                                                                                              |
| **Error**   | Inline alert above the form; the notice comes from the server's error code (`USER_EXISTS`, `INVALID_CREDENTIALS`) or a 429 (`Too many tries. Wait a minute.`), and the typed email is kept |
| **Success** | Login returns to the page it came from; a new account opens `/start` (Epic 52 / Story 52-4)                                                                                                |

---

## Backend Integration

- API calls via native `fetch()` in `features/auth/context/AuthContext.tsx`
- JWT tokens stored as httpOnly cookies (refresh token) and localStorage (access token)
- Auth state managed by React Context (`AuthContext`)
- A failed token refresh ends the session only when the server refuses it (400, 401, 403); network and server errors keep it
- `utils/sessionOwner.ts` keeps the signed-in user id until sign-out, and for 7 days at most after the session was last live (sign-in, the 5-minute background check, or the moment it ends), so work done after an expiry is kept for that learner. A visit while signed out does not restart the 7 days

---

## Design Tokens Used

### Colors

| Token   | CSS Variable    | Usage                     |
| ------- | --------------- | ------------------------- |
| Primary | `--accent-fill` | Submit button             |
| Error   | `--color-error` | Validation/error messages |
| —       | `--ink-1`       | Form labels               |
| —       | `--ink-2`       | Helper text, links        |
| —       | `--card`        | Form card background      |

### Spacing

| Token        | Value | Usage                   |
| ------------ | ----- | ----------------------- |
| `--space-md` | 16px  | Gap between form fields |
| `--space-lg` | 24px  | Card padding            |
| `--space-xl` | 32px  | Page section padding    |

### Component Classes

| Class                    | Usage                  |
| ------------------------ | ---------------------- |
| `.input-base`            | Text input fields      |
| `Box variant="elevated"` | Form container card    |
| `.flex-col-center`       | Centered column layout |
| `.gap-md` / `.gap-lg`    | Flex gaps              |

---

## Visual Acceptance Criteria

- [ ] Close and the title on one row; no card and no top bar
- [ ] Login form has email + password fields + "Sign in" + "Create account" button
- [ ] Register form has email + password + display name + confirm password + "Sign in instead" button
- [ ] Loading state disables fields and shows spinner on button
- [ ] Error state shows a neutral notice above the main button
- [ ] All colors reference CSS variables (no hardcoded hex values)
- [ ] WCAG AA contrast ratios
- [ ] ARIA labels on all form inputs and buttons
- [ ] Verified via Playwright browser screenshot
