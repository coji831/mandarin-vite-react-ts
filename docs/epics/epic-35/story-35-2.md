---
purpose: "Story 35-2 — additive SrsCardState mastery columns and audio_spoken production accounting in ReviewService.recordRating"
status: completed
last-verified: 2026-12-18
type: story
---

# Story 35-2: Mastery Schema + `audio_spoken` Production Accounting

**Status:** completed

## Requirement

**As a** backend engineer, **I want** the locked mastery predicate to have real backing on
`SrsCardState` and to be maintained in `recordRating`, **so that** `isMastered` reflects actual spoken
production evidence.

Additive columns only; existing rows stay valid and `ReviewLog` stays unwritten (D2, D13).

### Acceptance criteria

- [x] Additive migration `20261219090000_add_srs_mastery_columns`: `stabilityDays Float @default(0)`,
      `productionSuccessCount Int @default(0)`, `productionSessionCount Int @default(0)`,
      `lastProductionAt DateTime?`, with `schema.prisma` updated in the same commit. _Verify: static
      migration assertion test; `npx prisma validate`._
- [x] `audio_spoken` good/easy increments `productionSuccessCount`, sets
      `stabilityDays = max(stabilityDays, intervalDays)`, increments `productionSessionCount` on a new
      UTC day and updates `lastProductionAt`; `again` resets `stabilityDays = 0` (counters stay
      cumulative). _Verify: `ReviewService` unit tests._
- [x] Other dimensions and `skillDimension: null` rows are untouched; `isMastered` stays false for
      them. _Verify: `modules/review/__tests__/mastery-seam.test.ts`._
- [x] Simulated multi-day successes flip `isMastered` true; two productions on the same UTC day count
      as 1 session → false. _Verify: `mastery-seam.test.ts`._

### Rules

- Hand-written additive SQL only; `prisma migrate deploy` — never `prisma migrate reset`; migration
  names are after `20261218010000`.
- `SrsCardState` unique index (`[userId, itemType, itemId, skillDimension]`) and the `ReviewItem`
  legacy model are untouched.
- `stabilityDays` semantics documented in `ReviewService` so Epic 45 can swap in real FSRS stability.

## Verification

| Command                                                 | Result                                                                                                     |
| ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `npm run typecheck --workspace=@mandarin/backend`       | Pass — `tsc --noEmit`, 0 errors                                                                            |
| `npm test` (changed)                                    | Pass — backend 7 files / 85 tests; shared-constants 9 / 73; shared-utils 3 / 82; frontend no changed tests |
| `cd apps/backend && npx vitest run src/modules/review`  | Pass — 6 files / 72 tests (ReviewService unit, repository, seam contract, migration shape)                 |
| `cd apps/backend && npx vitest run` (full backend unit) | Pass — 165 files / 1693 tests                                                                              |
| `cd apps/backend && npx prisma validate`                | Pass — schema valid                                                                                        |
| `npm run lint`                                          | Pass — 0 errors (30 pre-existing frontend warnings)                                                        |
| `npm run build`                                         | Pass — all workspaces build (shared-utils, backend `tsc`, frontend `tsc -b && vite build`)                 |
| `npm run format:check:changed`                          | Pass — every changed file formatted (schema.prisma / migration.sql ignored by Prettier)                    |

## Status

- Commits: `apps/backend/prisma/migrations/20261219090000_add_srs_mastery_columns/migration.sql` +
  `apps/backend/prisma/schema.prisma` (four additive `SrsCardState` mastery columns);
  `apps/backend/src/modules/review/services/ReviewService.ts` (`audio_spoken` mastery accounting,
  `stabilityDays` semantics documented for Epic 45);
  `apps/backend/src/modules/review/repositories/ReviewRepository.ts` + `types/review.ts` (mastery
  fields on upsert update/create and types); tests `modules/review/__tests__/mastery-seam.test.ts`,
  `modules/review/__tests__/srs-mastery-migration.test.ts`, extended `ReviewService.test.ts` /
  `ReviewRepository.test.ts`, line-pin update in `optional-auth-coverage.test.ts`.
- Not done / limitations: schema + write-path accounting only; the review wiring repair lands in
  35-3/35-4.
