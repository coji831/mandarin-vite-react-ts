---
purpose: "Story 35-2 — additive SrsCardState mastery columns and audio_spoken production accounting in ReviewService.recordRating"
status: planned
last-verified: 2026-12-18
type: story
---

# Story 35-2: Mastery Schema + `audio_spoken` Production Accounting

**Status:** planned

## Requirement

**As a** backend engineer, **I want** the locked mastery predicate to have real backing on
`SrsCardState` and to be maintained in `recordRating`, **so that** `isMastered` reflects actual spoken
production evidence.

Additive columns only; existing rows stay valid and `ReviewLog` stays unwritten (D2, D13).

### Acceptance criteria

- [ ] Additive migration `20261219090000_add_srs_mastery_columns`: `stabilityDays Float @default(0)`,
      `productionSuccessCount Int @default(0)`, `productionSessionCount Int @default(0)`,
      `lastProductionAt DateTime?`, with `schema.prisma` updated in the same commit. _Verify: static
      migration assertion test; `npx prisma validate`._
- [ ] `audio_spoken` good/easy increments `productionSuccessCount`, sets
      `stabilityDays = max(stabilityDays, intervalDays)`, increments `productionSessionCount` on a new
      UTC day and updates `lastProductionAt`; `again` resets `stabilityDays = 0` (counters stay
      cumulative). _Verify: `ReviewService` unit tests._
- [ ] Other dimensions and `skillDimension: null` rows are untouched; `isMastered` stays false for
      them. _Verify: `modules/review/__tests__/mastery-seam.test.ts`._
- [ ] Simulated multi-day successes flip `isMastered` true; two productions on the same UTC day count
      as 1 session → false. _Verify: `mastery-seam.test.ts`._

### Rules

- Hand-written additive SQL only; `prisma migrate deploy` — never `prisma migrate reset`; migration
  names are after `20261218010000`.
- `SrsCardState` unique index (`[userId, itemType, itemId, skillDimension]`) and the `ReviewItem`
  legacy model are untouched.
- `stabilityDays` semantics documented in `ReviewService` so Epic 45 can swap in real FSRS stability.

## Verification

| Command                                           | Result                    |
| ------------------------------------------------- | ------------------------- |
| `npm run typecheck --workspace=@mandarin/backend` | pending — filled at close |
| `npm test` (changed)                              | pending — filled at close |
| `cd apps/backend && npx prisma validate`          | pending — filled at close |
| `npm run format:check:changed`                    | pending — filled at close |

## Status

- Commits: —
- Not done / limitations: schema + write-path accounting only; the review wiring repair lands in
  35-3/35-4.
