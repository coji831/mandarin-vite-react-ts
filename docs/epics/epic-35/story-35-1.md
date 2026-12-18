---
purpose: "Story 35-1 — seam contracts: mastery predicate/studied-set, LoopPreview and StudyQueue types, the two route keys and study band constants"
status: planned
last-verified: 2026-12-18
type: story
---

# Story 35-1: Seam Contracts — Mastery, `LoopPreview`, Route Keys & Study Bands

**Status:** planned

## Requirement

**As a** backend engineer, **I want** the shared mastery predicate/studied-set, the `LoopPreview`
contract + provider map, the two route keys and band constants to exist as shared contracts, **so
that** consumers (38, 39, 40, 41, 42, 43, 44) and every story of this epic import one source of truth.

Contract-first: no backend code lands here; the values equal the locked predicate and the seam
contracts (D1, D3, D12).

### Acceptance criteria

- [ ] `packages/shared-constants` exports `MASTERY_THRESHOLDS`, `isMastered`, `getStudiedSet`
      (`src/mastery.js`), `STUDY_SKILL_MODES`, `STUDY_BAND_BOUNDS` (`src/study.js`),
      `REVIEW_ITEM_TYPE_ALIASES` and `normalizeReviewItemType` (`src/srs.js`), with barrel exports and
      `index.d.ts` parity. _Verify: shared-constants contract tests + typecheck._
- [ ] `isMastered` boundaries pinned (stability 20.99/21, 2/3 productions, 1/2 sessions;
      non-`audio_spoken` and `null` dimension → false), constants frozen, barrel re-export identity
      (AC13). _Verify: `packages/shared-constants/src/__tests__/mastery.test.js`._
- [ ] `packages/shared-types/src/index.ts` exports `LoopPreview*` + `StudyQueue*` + the additive quiz
      fields, dependency-free, and builds. _Verify: `packages/shared-types` typecheck/build._
- [ ] `ROUTE_PATTERNS.studyQueue = "/v1/study/queue"` and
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

| Command                                                                    | Result                    |
| -------------------------------------------------------------------------- | ------------------------- |
| `npm run typecheck`                                                        | pending — filled at close |
| `npm test` (changed)                                                       | pending — filled at close |
| `cd packages/shared-constants && npx vitest run --config vitest.config.ts` | pending — filled at close |
| `npm run format:check:changed`                                             | pending — filled at close |

## Status

- Commits: —
- Not done / limitations: contracts only; the consumers land in 35-2 … 35-15.
