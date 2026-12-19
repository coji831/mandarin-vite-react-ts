---
purpose: "Story 38-1 — Band contract"
status: planned
last-verified: 2026-12-19
type: story
---

# Story 38-1: Band contract

**Status:** planned

## Requirement

**As a** backend and frontend engineer, **I want** one band contract in shared constants, **so that** composer, test and UI import the same numbers.

Contract-first: no service logic lands here.

### Acceptance criteria

- [ ] `FAST_CASUAL_BAND_BOUNDS` (75-85 / 15-25 / 0) and `FAST_CASUAL_RESPONSE_WINDOW_MS = 5000` in `shared-constants/src/study.js` plus `.d.ts`. _Verify: constants test._
- [ ] `StudyQueueItem` gains optional `responseWindowMs` and `replayAllowed`; `standard_hsk` shape unchanged. _Verify: type test._

### Rules

- Decisions 1 and 2 (README): 5 s window, 75-85 / 15-25 / exactly 0.
- Shared constants stay dependency-free.

## Verification

| Command | Result |
| ------- | ------ |
| `npm run test` | — |

## Status

- Commits: —
- Not done / limitations: —
