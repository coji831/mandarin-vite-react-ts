---
purpose: "Story 40-7 — Pinyin-IME drill, pinned 0% Handwriting badge and readiness indicator (frontend)"
status: planned
last-verified: 2026-12-20
type: story
---

# Story 40-7: IME drill and 0% Handwriting badge

**Status:** planned

## Requirement

**As a** Fast Casual learner, **I want** to pick the right character from Pinyin candidates and see that this track has no handwriting, **so that** I build the input skill WeChat and search actually use.

### Acceptance criteria

- [ ] The IME drill shows a Pinyin prompt and candidates as `Chip` (interactive, `active` sets `aria-pressed`). Only the correct candidate is accepted.
- [ ] Feedback is text in an `aria-live="polite"` region, not colour alone.
- [ ] There is no handwriting input on this track.
- [ ] A pinned "0% Handwriting" `Badge` renders on the Fast Casual reader surfaces beside `ReaderCoachmark` (`apps/frontend/src/features/readers/components/ReaderCoachmark.tsx`). A component test asserts it.
- [ ] The badge is hidden for guest and for a learner with no PhaseGate.
- [ ] The readiness indicator is a `Badge` plus one sentence naming the measured signals, on the reports archetype.
- [ ] Styles use `var(--token)` only. Disabled states use `var(--ink-quiet)`, not opacity.

### Rules

- The candidate picker is a `Chip` stopgap. A proper candidate-list component is a spine change request, not a local component.
- Components import from `@coji831/spine-react` at the call site, not through `src/shared/components/index.tsx`.

## Verification

| Command                        | Result            |
| ------------------------------ | ----------------- |
| `npm run test` (apps/frontend) | not run (planned) |
| `npm run lint` (apps/frontend) | not run (planned) |

## Status

- Commits: none yet.
- Not done / limitations: candidate-list component pending a spine change request (see the README design note).
