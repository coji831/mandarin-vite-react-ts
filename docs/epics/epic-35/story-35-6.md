---
purpose: "Story 35-6 — study-queue candidate selection: recognition reachability, writing-subset filter, grammar level order, multi-level dedupe"
status: planned
last-verified: 2026-12-18
type: story
---

# Story 35-6: Composer Candidates I — Recognition Reachability, Writing Subset, Grammar Order

**Status:** planned

## Requirement

**As a** backend engineer, **I want** the three bands filled from the right pools with no exclusion
leaks, **so that** recognition is 100 % reachable, writing is subset-only and grammar stays in level
order.

The real symbol is `Character.isHskHandwritingSubset` (`schema.prisma:265`) — no snake_case field
exists (P2; D6).

### Acceptance criteria

- [ ] Every HSK 1–2 word is reachable via `digital_recognition`; ordering hints (`casualSpokenRank`,
      `isFoundationalAnchor`, `frequencyRank`) order only, never exclude (AC3). _Verify: test over
      L1–2 word ids._
- [ ] Writing strictly `Character.isHskHandwritingSubset = true` in the query
      (`where: { isHskHandwritingSubset: true, hskLevel: { in: [1, 2] } }`) — a seeded non-subset
      character is rejected/never appears (AC2). _Verify: rejection test._
- [ ] Grammar enters the reading band only when `PhaseGate.phase1Passed === true`, ordered
      `hskLevel asc, sortOrder asc`, capped at 1/3 of the band; no level-2 pattern before a level-1
      one (AC4 ordering). _Verify: ordering test._
- [ ] Multi-level tags deduped by wordId (HSK 1–2 membership if any tag ∈ {1,2}); empty pools degrade
      cleanly. _Verify: unit tests._

### Rules

- 70/148 withdrawn: AC4 is an ordering property over existing rows, not a threshold.
- `SRS_ITEM_TYPES` stays closed at 5 — queue-level `itemType: "grammar"` is not an SRS item type;
  grammar items are not rated through `/v1/review/result` in v1.
- A word with a `skillDimension: null` legacy row is treated as unstudied for `digital_recognition`
  selection; `isMastered` is false.

## Verification

| Command                                           | Result                    |
| ------------------------------------------------- | ------------------------- |
| `npm run typecheck --workspace=@mandarin/backend` | pending — filled at close |
| `npm test` (changed)                              | pending — filled at close |
| `npm run format:check:changed`                    | pending — filled at close |

## Status

- Commits: —
- Not done / limitations: candidate pools only; PS-02, interleaving and chunk frames land in 35-7.
