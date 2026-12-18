---
purpose: "Story 35-6 — study-queue candidate selection: recognition reachability, writing-subset filter, grammar level order, multi-level dedupe"
status: completed
last-verified: 2026-12-18
type: story
---

# Story 35-6: Composer Candidates I — Recognition Reachability, Writing Subset, Grammar Order

**Status:** completed

## Requirement

**As a** backend engineer, **I want** the three bands filled from the right pools with no exclusion
leaks, **so that** recognition is 100 % reachable, writing is subset-only and grammar stays in level
order.

The real symbol is `Character.isHskHandwritingSubset` (`schema.prisma:265`) — no snake_case field
exists (P2; D6).

### Acceptance criteria

- [x] Every HSK 1–2 word is reachable via `digital_recognition`; ordering hints (`casualSpokenRank`,
      `isFoundationalAnchor`, `frequencyRank`) order only, never exclude (AC3). _Verify: test over
      L1–2 word ids._
- [x] Writing strictly `Character.isHskHandwritingSubset = true` in the query
      (`where: { isHskHandwritingSubset: true, hskLevel: { in: [1, 2] } }`) — a seeded non-subset
      character is rejected/never appears (AC2). _Verify: rejection test._
- [x] Grammar enters the reading band only when `PhaseGate.phase1Passed === true`, ordered
      `hskLevel asc, sortOrder asc`, capped at 1/3 of the band; no level-2 pattern before a level-1
      one (AC4 ordering). _Verify: ordering test._
- [x] Multi-level tags deduped by wordId (HSK 1–2 membership if any tag ∈ {1,2}); empty pools degrade
      cleanly. _Verify: unit tests._

### Rules

- 70/148 withdrawn: AC4 is an ordering property over existing rows, not a threshold.
- `SRS_ITEM_TYPES` stays closed at 5 — queue-level `itemType: "grammar"` is not an SRS item type;
  grammar items are not rated through `/v1/review/result` in v1.
- A word with a `skillDimension: null` legacy row is treated as unstudied for `digital_recognition`
  selection; `isMastered` is false.

## Verification

| Command                                               | Result                                                                                                                                  |
| ----------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run typecheck --workspace=@mandarin/backend`     | Pass — `tsc --noEmit`, 0 errors                                                                                                         |
| `cd apps/backend && npx vitest run src/modules/study` | Pass — 11 files / 81 tests (repository, provider, composer, candidate seam, allocator, property, HTTP route matrix, module DI, OpenAPI) |
| `npm test` (changed)                                  | Pass — backend 7 files / 43 tests; shared-constants 9 / 73; shared-utils 3 / 82; frontend no changed test files                         |
| `npm run lint`                                        | Pass — 0 errors (30 pre-existing frontend warnings)                                                                                     |
| `npm run build`                                       | Pass — all workspaces build (backend `tsc` + openapi copy, frontend `tsc -b && vite build`)                                             |
| `npm run check:module-boundaries`                     | Pass — shared never imports features/modules; naming guard clean (grammar read through the study-module repository)                     |
| `npm run format:check:changed`                        | Pass — 8 changed files formatted                                                                                                        |

## Status

- Commits: `feat(story-35-6): fill study queue pools with subset and grammar order` — recognition
  pool is the full HSK 1–2 set (any `WordHskLevel` tag ∈ {1,2}, deduped by wordId, hints order only
  and never exclude, no `take`, unstudied-for-`digital_recognition` first with `skillDimension: null`
  legacy rows treated as unstudied); writing query is strictly
  `{ isHskHandwritingSubset: true, hskLevel: { in: [1, 2] } }`; study-module repository reads
  `GrammarPattern` (HSK 1–2, ordered `hskLevel asc, sortOrder asc`) and the composer lets grammar
  enter the reading band only when `phase1Passed === true`, in level order, capped at 1/3 of the
  band (grammar never counts as reading capacity, so allocator behaviour is unchanged); tests for
  reachability, subset rejection, grammar gating/order/cap, multi-level dedupe and empty-pool
  degradation.
- Not done / limitations: candidate pools only; PS-02, interleaving and chunk frames land in 35-7.
