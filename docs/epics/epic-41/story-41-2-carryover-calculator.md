---
purpose: "Story 41-2 — Carryover calculator, pure function over learner state (backend)"
status: planned
last-verified: 2026-12-20
type: story
---

# Story 41-2: Carryover calculator

**Status:** planned

## Requirement

**As a** learner switching paths, **I want** an exact count of what carried over, **so that** the summary shows what I keep.

Pure function; no I/O. Mastery comes from Epic 35's `isMastered` and `getStudiedSet` in `packages/shared-constants`.

### Acceptance criteria

- [ ] Carried spoken count = rows with `skillDimension = 'audio_spoken'` and `isMastered` true, within HSK 1-2 overlap (`packages/shared-constants/src/mastery.js:27`).
- [ ] Carried recognition count = `digital_recognition` rows with `studyCount > 0` via `getStudiedSet(rows, { skillDimension: "digital_recognition" })` (`mastery.js:57`).
- [ ] Property test (AC2): for a generated learner the summary counts equal the counts recomputed from the same state.
- [ ] Residual by tier is returned alongside the carried counts.

### Rules

- No Epic 41-local mastery rule. `isMastered` is not called on `digital_recognition` (it only accepts `audio_spoken`).
- Pure: no Prisma import in the calculator module.

## Verification

| Command                                  | Result |
| ---------------------------------------- | ------ |
| `npx vitest run` on the calculator test (apps/backend) | — |

## Status

- Commits: none yet.
- Not done / limitations: none planned.
