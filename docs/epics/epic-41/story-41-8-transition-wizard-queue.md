---
purpose: "Story 41-8 — Transition wizard and gap queue (frontend, wizard and list archetypes)"
status: planned
last-verified: 2026-12-20
type: story
---

# Story 41-8: Transition wizard and gap queue

**Status:** planned

## Requirement

**As a** learner switching paths, **I want** a four-step wizard and a readable queue, **so that** I see the lock and the cap before I commit.

Transition flow: wizard archetype, 720 px, focus (page-archetypes.md section 13). Gap queue: list archetype, 1200 px, browse.

### Acceptance criteria

- [ ] Wizard steps: review carryover, review residual by tier, confirm daily cap, result. Progress plus "Step N of 4" text; no `Stepper`.
- [ ] AC7 (UI-FIX-06): Tier 2 rows show the badge "Unlocks after Tier 1 Recognition" and no lock icon.
- [ ] AC7: the daily cap carries the Daily Bridge Cap tooltip with the README copy.
- [ ] Focus moves to the new step heading; step changes are announced in a live region.
- [ ] Offline: confirm is never auto-retried without its stored `Idempotency-Key`.

### Rules

- Tooltip import: confirm `Tooltip` from `@coji831/spine-react` at build time (it is absent from `.github/component-registry.json`); record the result here.
- Badge, Progress, Alert, Tooltip, RadioGroup, Input, Box, Empty from spine; Button and page shell from the repo.
- All eight states designed per surface.

## Verification

| Command                                                          | Result |
| ---------------------------------------------------------------- | ------ |
| `npm run test --workspace=@mandarin/frontend` (wizard and queue) | —      |

## Status

- Commits: none yet.
- Not done / limitations: Tooltip export to be confirmed at build.
