---
purpose: "Story 47-8: CR-01..06 and PS-01..06 compliance rows computed from fixture events and state; a missing row fails the report export."
status: planned
last-verified: 2026-12-22
type: planning
---

# Story 47-8: CR-01..06 and PS-01..06 compliance rows

**Status:** planned

## Requirement

**As an** admin, **I want** the twelve CR and PS compliance rows computed and reported, **so that** curriculum and path-switcher rules are checked against data.

Rows: CR-01 shared Pinyin/tone lock-in; CR-02 recognition vs handwriting split; CR-03 speaking quota; CR-04 Fast Casual 80/20/0; CR-05 rolling lag / pivot trigger; CR-06 zero-reset bridge; PS-01 zero-duplicate credit transfer; PS-02 beginner audio suppression; PS-03 carryover summary visibility; PS-04 handwriting subset filter; PS-05 recognition-before-handwriting; PS-06 grammar-on-known-words.

### Acceptance criteria

- [ ] All twelve rows computed from fixture events and state.
- [ ] Explicit test: a missing row fails the report export (AC5).

### Rules

- The row names are the pack's; the definitions come from the research Curriculum and Path-Switcher specs.

## Verification

| Command                        | Result            |
| ------------------------------ | ----------------- |
| `npm run test:changed:backend` | not run (planned) |

## Status

- Commits: none yet.
- Not done / limitations: none at planning.
