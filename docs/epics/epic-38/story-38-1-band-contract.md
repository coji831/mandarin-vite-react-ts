---
purpose: "Story 38-1 — Band contract"
status: completed
last-verified: 2026-12-19
type: story
---

# Story 38-1: Band contract

**Status:** completed

## Requirement

**As a** backend and frontend engineer, **I want** one band contract in shared constants, **so that** composer, test and UI import the same numbers.

Contract-first: no service logic lands here.

### Acceptance criteria

- [x] `FAST_CASUAL_BAND_BOUNDS` (75-85 / 15-25 / 0) and `FAST_CASUAL_RESPONSE_WINDOW_MS = 5000` in `shared-constants/src/study.js` plus `.d.ts`. _Verify: constants test._
- [x] `StudyQueueItem` gains optional `responseWindowMs` and `replayAllowed`; `standard_hsk` shape unchanged. _Verify: type test._

### Rules

- Decisions 1 and 2 (README): 5 s window, 75-85 / 15-25 / exactly 0.
- Shared constants stay dependency-free.

## Verification

| Command                                                                                 | Result |
| --------------------------------------------------------------------------------------- | ------ |
| `npx vitest run packages/shared-constants/src/__tests__/study-bands.test.js`            | pass   |
| `npx vitest run apps/backend/src/modules/study/__tests__/study-queue-item-type.test.ts` | pass   |
| `npm run test`                                                                          | pass   |
| `npm run build`                                                                         | pass   |

## Status

- Commits: f4916c94
- Not done / limitations: none
