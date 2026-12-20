---
purpose: "Story 41-2 — Carryover calculator, pure function over learner state (backend)"
status: completed
last-verified: 2026-12-20
type: story
---

# Story 41-2: Carryover calculator

**Status:** completed

## Requirement

**As a** learner switching paths, **I want** an exact count of what carried over, **so that** the summary shows what I keep.

Pure function; no I/O. Mastery comes from Epic 35's `isMastered` and `getStudiedSet` in `packages/shared-constants`.

### Acceptance criteria

- [x] Carried spoken count = rows with `skillDimension = 'audio_spoken'` and `isMastered` true, within HSK 1-2 overlap (`packages/shared-constants/src/mastery.js:27`).
- [x] Carried recognition count = `digital_recognition` rows with `studyCount > 0` via `getStudiedSet(rows, { skillDimension: "digital_recognition" })` (`mastery.js:57`).
- [x] Property test (AC2): for a generated learner the summary counts equal the counts recomputed from the same state.
- [x] Residual by tier is returned alongside the carried counts.

### Rules

- No Epic 41-local mastery rule. `isMastered` is not called on `digital_recognition` (it only accepts `audio_spoken`).
- Pure: no Prisma import in the calculator module.

## Verification

| Command                                                | Result                                                                                        |
| ------------------------------------------------------ | --------------------------------------------------------------------------------------------- |
| `npx vitest run src/modules/bridge` (apps/backend)     | 6 passed (5 unit branches, 1 AC2 property test over 200 seeded learners)                      |
| `npm run format:check` (new calculator and test files) | clean                                                                                         |
| `npm run lint`                                         | 0 errors                                                                                      |
| `npm run build`                                        | pass                                                                                          |
| `npm test` (changed scope)                             | 82 passed (shared-utils; the new untracked backend files are covered by the direct run above) |

## Status

- Completed: `computeCarryover` in `apps/backend/src/modules/bridge/services/carryoverCalculator.ts` (pure, no Prisma). Carried audio uses `isMastered` over HSK 1-2 overlap keys; carried recognition uses `getStudiedSet` with `digital_recognition`; residual by tier is returned per tier against a caller-supplied universe.
- Tier 2 credit is a passing-familiarity signal (`studyCount > 0`), per the Epic 41 decision.
- Not done / limitations: the HSK 1-2 overlap set and the per-tier universe are supplied by the caller; the content-side resolution lands in 41-3. The property test uses a seeded generator rather than `fast-check`, which is not a declared backend dependency. PS-02 beginner-audio exclusion is a drill filter owned by 41-6 and is not applied to these counts.
