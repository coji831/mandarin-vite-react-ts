---
purpose: "Story 35-10 — HSK 2 grammar-pattern batch to ≥ 148 HSK 1–2 patterns, seed load, level query and EXP-01 shortfall fallback"
status: planned
last-verified: 2026-12-18
type: story
---

# Story 35-10: Grammar Authoring B — HSK 2 Batch to ≥ 148 + Seed + Level Query

**Status:** planned

## Requirement

**As a** content engineer, **I want** the HSK 2 batch completed to ≥ 148 HSK 1–2 patterns and
queryable by level, **so that** AC11 is met or the measured shortfall is deferred to EXP-01.

Distribution guideline: L1 60 / L2 88 (total 148); the queue reads patterns through the existing
`GrammarRepository` Prisma queries, no runtime JSON read (D10).

### Acceptance criteria

- [ ] Total ≥ 148 HSK 1–2 patterns with sequential ids; validator passes. Also lands the validator
      HSK 1–2 count ≥ 148 rule here, together with the HSK 2 batch (deferred from 35-9, D10). _Verify:
      `npm run validate:grammar-content`._
- [ ] Seed loads them and `GET /v1/grammar/patterns?hskLevel=1|2` returns ≥ 148 across levels (AC11).
      _Verify: grammar tests + seed count check._
- [ ] If the target is not reached, the measured shortfall is recorded in the pack README as deferred
      to EXP-01. _Verify: `docs/epics/epic-35/README.md` record._

### Rules

- Queryable by level through the existing `GET /v1/grammar/patterns` filters (`hskLevel`); no route or
  schema change.
- `SRS_ITEM_TYPES` stays frozen (no `"grammar"` member); grammar items are not rated in v1.
- Update `apps/backend/scripts/verify/verify-seed-counts.ts` pinned grammar count in the same commit
  as the content; ids continue the `gr_XXXX` sequence, ≥ 3 examples each, every segment `entityId`
  resolves.

## Verification

| Command                                           | Result                    |
| ------------------------------------------------- | ------------------------- |
| `npm run validate:grammar-content`                | pending — filled at close |
| `npm test` (changed)                              | pending — filled at close |
| `npm run typecheck --workspace=@mandarin/backend` | pending — filled at close |
| `npm run format:check:changed`                    | pending — filled at close |

## Status

- Commits: —
- Not done / limitations: measuring the shortfall defers to EXP-01 if < 148.
