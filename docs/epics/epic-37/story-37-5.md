---
purpose: "Story 37-5 — Dashboard gauge, banner and nudge, guest parity"
status: completed
last-verified: 2026-12-19
type: story
---

# Story 37-5: Dashboard gauge, banner and nudge, guest parity

**Status:** completed

## Requirement

**As a** learner, **I want** to see my weekly minutes and be nudged to speak, **so that** I close the gap before the exam.

Archetype `overview`; the design note in the README applies.

### Acceptance criteria

- [x] A `Progress` bar shows "N / 120 min" as text. _Verify: component test._
- [x] The two-week banner (`Alert`, no dismiss) has the primary CTA "Start 15-Min Guided Prompt Now" and tutor links secondary. _Verify: test._
- [x] The below-pace nudge is an info `Alert` with `role="status"`; nothing gates a route. _Verify: test._
- [x] Guests see the gauge from the session store. _Verify: guest test._
- [x] Loading, empty and error states render. _Verify: tests._

### Rules

- Tokens only; forced-colors block for the gauge fill; targets at least 28 px, primary 44 px.
- No page-scoped layout CSS.

## Verification

| Command                                           | Result                                                |
| ------------------------------------------------- | ----------------------------------------------------- |
| `npm run format:check`                            | pass                                                  |
| `npm run lint`                                    | pass (0 errors)                                       |
| `npm run lint:css --workspace=@mandarin/frontend` | pass (no stylesheet added; spine `Progress` owns CSS) |
| `npm run build`                                   | pass                                                  |
| `npm test`                                        | pass (changed scope)                                  |
| `npm run check:module-boundaries`                 | pass                                                  |
| `npm run check:registry-stories`                  | pass                                                  |
| `npm run check:closure`                           | pass (0 dangling)                                     |

## Status

- Commits: fc3400df
- Spine gaps: none. `Alert` has no dismiss unless `onDismiss` is passed (the banner passes none); `Progress` ships a `forced-colors` block and reduced-motion handling, so no local gauge CSS exists. The `warn` banner is announced `role="alert"` by spine; the info nudge is `role="status"`.
- Route: `learn_speaking_prompt` (`/learn/speaking-prompt`) added to `paths.ts` here because 37-6 had not; 37-6 adds the route and page inventory row.
- Not done / limitations: the below-pace nudge is remembered per ISO week in `localStorage` on this device.
