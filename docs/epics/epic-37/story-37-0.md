---
purpose: "Story 37-0 — Plan pack and AC5 reconciliation"
status: planned
last-verified: 2026-12-19
type: story
---

# Story 37-0: Plan pack and AC5 reconciliation

**Status:** planned

## Requirement

**As a** learner and engineer, **I want** the epic 37 pack, with AC5 reconciled in the planning file, **so that** every later story builds on one binding plan.

This story is the plan commit itself.

### Acceptance criteria

- [ ] `docs/epics/epic-37/` holds the README and stories 37-0 to 37-7 in template shape. _Verify: file list._
- [ ] `docs/planning/epics/epic-37.md` AC5 and the owner-decision bullet, and the `epics-25-49.md` row, state the fixed 120-minute floor. _Verify: grep `weeklyStudyHours` in both._
- [ ] `epic-status` stays `planned`. _Verify: front-matter._

### Rules

- Docs only; no code, no `Co-authored-by` trailer.

## Verification

| Command                        | Result                |
| ------------------------------ | --------------------- |
| `npm run check:commit-message` | see the commit record |
| `npm run format:check`         | see the commit record |

## Status

- Commits: 00
- Not done / limitations: none
