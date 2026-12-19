---
purpose: "Story 39-7 — Browse recommendation strip"
status: planned
last-verified: 2026-12-19
type: story
---

# Story 39-7: Browse recommendation strip

**As a** learner on the Browse dashboard, **I want** up to three suggested passages with a reason, **so that** I can pick my next reading and dismiss the ones I do not want.

The strip renders on the dashboard only, per A32; it never renders on the reader route.

## Acceptance criteria

- [ ] The strip renders at most three cards on `DashboardPage` (overview archetype), each with its reason line. Verify: component test.
- [ ] Dismissed `passageId`s persist in `localStorage` and stay hidden on reload. Verify: story assertion.
- [ ] Dismiss is labelled with the passage title; focus moves on dismiss. Verify: component test.
- [ ] Empty and error responses hide the section; guests see no strip. Verify: component test.

## Rules

- Spine `Card`, `Badge` (HSK level) and `TextLink`; the dismiss control is composed by the consumer. Engineer verifies `spine://components/Card` before starting.
- No strip inside the reader route (A32).
- Depends on 39-6.

## Verification

| Command                                                   | Result                       |
| --------------------------------------------------------- | ---------------------------- |
| `quality-gates` Tier 1 (rows 1-5, 21)                     | pending (story not started)  |

## Status

- Commits: none yet.
- Not done / limitations: all acceptance criteria pending.
