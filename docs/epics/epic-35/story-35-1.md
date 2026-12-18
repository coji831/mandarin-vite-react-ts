---
purpose: "Story 35-1 — seam contracts: mastery predicate/studied-set, LoopPreview and StudyQueue types, the two route keys and study band constants"
status: completed
last-verified: 2026-12-18
type: story
---

# Story 35-1: Seam Contracts — Mastery, `LoopPreview`, Route Keys & Study Bands

**Status:** completed

## Requirement

**As a** backend engineer, **I want** the shared mastery predicate/studied-set, the `LoopPreview`
contract + provider map, the two route keys and band constants to exist as shared contracts, **so
that** consumers (38, 39, 40, 41, 42, 43, 44) and every story of this epic import one source of truth.

Contract-first: no backend code lands here; the values equal the locked predicate and the seam
contracts (D1, D3, D12).

### Acceptance criteria

- [x] `packages/shared-constants` exports `MASTERY_THRESHOLDS`, `isMastered`, `getStudiedSet`
      (`src/mastery.js`), `STUDY_SKILL_MODES`, `STUDY_BAND_BOUNDS` (`src/study.js`),
      `REVIEW_ITEM_TYPE_ALIASES` and `normalizeReviewItemType` (`src/srs.js`), with barrel exports and
      `index.d.ts` parity. _Verify: shared-constants contract tests + typecheck._
- [x] `isMastered` boundaries pinned (stability 20.99/21, 2/3 productions, 1/2 sessions;
      non-`audio_spoken` and `null` dimension → false), constants frozen, barrel re-export identity
      (AC13). _Verify: `packages/shared-constants/src/__tests__/mastery.test.js`._
- [x] `packages/shared-types/src/index.ts` exports `LoopPreview*` + `StudyQueue*` + the additive quiz
      fields, dependency-free, and builds. _Verify: `packages/shared-types` typecheck/build._
- [x] `ROUTE_PATTERNS.studyQueue = "/v1/study/queue"` and
      `ROUTE_PATTERNS.goalRouterPreview = "/v1/goal-router/preview"` in `index.js` + `index.d.ts`.
      _Verify: `route-patterns.test.js` + `study-bands.test.js`._

### Rules

- `packages/shared-types` stays dependency-free — no `zod`; it has no test runner (`"test": "echo \"No
tests yet\""`), so contracts are pinned via typecheck/build and OpenAPI parity.
- Mastery predicate is locked: `audio_spoken`, stability ≥ 21 days, ≥ 3 successful productions across
  ≥ 2 sessions; pure, DB-agnostic, no Prisma in shared-constants.
- `SRS_ITEM_TYPES` stays closed at 5 members (no `"grammar"` member); the pre-existing duplicate
  `radicalsCharacters` key is untouched.
- No backend code, no route handler, no consumer wiring in this story.

## Verification

| Command                                                                    | Result                                                                                                                                     |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `npm run typecheck`                                                        | Pass — backend + shared-utils `tsc --noEmit`, 0 errors; `npx tsc -p packages/shared-types/tsconfig.json --noEmit` 0 errors                 |
| `npm test` (changed)                                                       | Pass — backend 61 files / 772 tests, frontend 150 files / 1085 tests, shared-constants 9 files / 73 tests, shared-utils 3 files / 82 tests |
| `cd packages/shared-constants && npx vitest run --config vitest.config.ts` | Pass — 9 files / 73 tests                                                                                                                  |
| `npm run lint`                                                             | Pass — 0 errors (30 pre-existing frontend warnings)                                                                                        |
| `npm run build`                                                            | Pass — all workspaces build (shared-utils, backend `tsc`, frontend `tsc -b && vite build`)                                                 |
| `npm run format:check:changed`                                             | Pass — 11 changed files, every changed file formatted                                                                                      |

## Status

- Commits: `packages/shared-constants/src/mastery.js` (`MASTERY_THRESHOLDS`, `isMastered`,
  `getStudiedSet`), `src/study.js` (`STUDY_SKILL_MODES`, `STUDY_SKILL_MODE_VALUES`,
  `STUDY_BAND_BOUNDS`), `src/srs.js` (`REVIEW_ITEM_TYPE_ALIASES`, `normalizeReviewItemType`),
  `src/index.js` + `src/index.d.ts` (route keys `studyQueue`, `goalRouterPreview`, barrel exports,
  declarations); `packages/shared-types/src/index.ts` (`SkillDimension`, `StudySkillMode`,
  `LoopPreview*`, `StudyQueue*`, additive quiz fields); contract tests `mastery.test.js`,
  `study-bands.test.js`, extended `srs.test.js` + `route-patterns.test.js`.
- Not done / limitations: contracts only; the consumers land in 35-2 … 35-15.
