---
purpose: "Story 46-7 - HSK exam-prep surface (epic 46 AC3)"
status: planned
last-verified: 2026-12-22
type: planning
---

# Story 46-7: Exam-prep mode UI: part picker, timed mock, results (FE)

**Status:** planned

## Requirement

**As a** learner, **I want** to pick a part, take a timed mock and see results and a prediction, **so that** I can rehearse the exam.

Archetypes per A37: `list` (part picker), `detail` (timed mock, chrome-recessed, timer in top bar), `reports` (results). Pages register in `.github/page-inventory.json`. Dense contract: `uiux-fundamentals.md` #10 (`tabular-nums`, status via roles, row-height tokens). Needs 46-4 to 46-6.

### Acceptance criteria

- [ ] Part picker lists only parts with authored items; each part is repeatable independently. Verify: component test.
- [ ] Timed mock shows a countdown, autosubmits at zero, supports keyboard answers. Verify: component test with fake timers.
- [ ] Results show score, prediction band and history for users; guests see the session-local score with a sign-in prompt for saving. Verify: component test.
- [ ] States covered: default, focus-visible, disabled, loading, empty, error, offline (submit disabled, answers kept). Verify: Storybook stories plus e2e smoke.
- [ ] Page entries in `page-inventory.json` pass `check:page-inventory`. Verify: the check.

### Rules

- Spine components imported at the call site, tokens only; a spine gap is a scope question.
- Design note section in the README is updated by this story before build.

## Verification

| Command             | Result  |
| ------------------- | ------- |
| `npm test` (Tier 1) | pending |

## Status

- Commits: none yet.
- Not done / limitations: not started.
