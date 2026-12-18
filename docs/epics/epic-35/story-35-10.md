---
purpose: "Story 35-10 — HSK 2 grammar-pattern batch to ≥ 148 HSK 1–2 patterns, seed load, level query and EXP-01 shortfall fallback"
status: completed
last-verified: 2026-12-18
type: story
---

# Story 35-10: Grammar Authoring B — HSK 2 Batch to ≥ 148 + Seed + Level Query

**Status:** completed

## Requirement

**As a** content engineer, **I want** the HSK 2 batch completed to ≥ 148 HSK 1–2 patterns and
queryable by level, **so that** AC11 is met or the measured shortfall is deferred to EXP-01.

Distribution guideline: L1 60 / L2 88 (total 148); the queue reads patterns through the existing
`GrammarRepository` Prisma queries, no runtime JSON read (D10).

### Acceptance criteria

- [x] Total ≥ 148 HSK 1–2 patterns with sequential ids; validator passes. Also lands the validator
      HSK 1–2 count ≥ 148 rule here, together with the HSK 2 batch (deferred from 35-9, D10). _Verify:
      `npm run validate:grammar-content`._ — Measured L1 60 · L2 88 · L3 2 · L4 3 = 153 patterns
      (461 examples, 42 relations), exactly 148 HSK 1–2; new pure helpers
      `countHsk1To2Patterns` / `validateHsk1To2PatternCount` + CLI rule (`MIN_HSK_1_2_PATTERNS = 148`).
- [x] Seed loads them and `GET /v1/grammar/patterns?hskLevel=1|2` returns ≥ 148 across levels (AC11).
      _Verify: grammar tests + seed count check._ — New fixture-backed controller→service→repository
      test (`grammar-level-query.test.ts`): `hskLevel=1` → 60 rows, `hskLevel=2` → 88 rows, sum 148;
      seed-count gate pinned `grammarHsk1To2` 148 / manifest `grammar-patterns.json` 153; DB
      integration floors updated to L1 ≥ 60, L2 ≥ 88, HSK 1–2 ≥ 148.
- [x] If the target is not reached, the measured shortfall is recorded in the pack README as deferred
      to EXP-01. _Verify: `docs/epics/epic-35/README.md` record._ — Not triggered: the target was
      reached (148 exactly), so no EXP-01 shortfall record was needed.

### Rules

- Queryable by level through the existing `GET /v1/grammar/patterns` filters (`hskLevel`); no route or
  schema change.
- `SRS_ITEM_TYPES` stays frozen (no `"grammar"` member); grammar items are not rated in v1.
- Update `apps/backend/scripts/verify/verify-seed-counts.ts` pinned grammar count in the same commit
  as the content; ids continue the `gr_XXXX` sequence, ≥ 3 examples each, every segment `entityId`
  resolves.

## Verification

| Command                                           | Result                                                                                                                                                                                                                                                                                                                    |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run validate:grammar-content`                | Pass — `✅ 153 patterns authored (target ≥21)`; `✅ 148 HSK 1-2 patterns authored (target ≥148)`; `✅ Grammar content valid`; measured split L1 60 · L2 88 · L3 2 · L4 3 (461 examples, 42 relations)                                                                                                                     |
| `npm test` (changed)                              | Pass — backend `--changed` 5 files / 52 tests; shared-constants 9 / 73; shared-utils 3 / 82; frontend no changed tests; targeted backend grammar/seed suites 8 files / 88 tests (validate-grammar-content, verify-seed-counts, tone-gate-drills-seed, verify-pipeline, grammar controller/service/repository/level-query) |
| `npm run typecheck --workspace=@mandarin/backend` | Pass — `tsc --noEmit` exit 0                                                                                                                                                                                                                                                                                              |
| `npm run format:check:changed`                    | Pass — `14 file(s) changed vs HEAD, 11 checked, 3 skipped as ignored or unknown — every changed file is formatted`                                                                                                                                                                                                        |
| `npm run check:doc-links`                         | Pass — 788 files scanned, 127 current / 127 baseline, 0 new, 0 stale                                                                                                                                                                                                                                                      |

## Status

- Commits: `feat(story-35-10): complete HSK 2 grammar batch and count rule` — appended 80 HSK 2
  patterns (`gr_0074`…`gr_0153`, `phase` 2, `hskLevel` 2, 3 examples each, 240 new examples, every
  segment `entityId` resolved from `characters.json`/`words.json`) + 22 natural relations to
  `content/seed/phase2/grammar-patterns.json`; added the validator HSK 1–2 count ≥ 148 pure helpers
  - CLI rule in `scripts/validate-grammar-content.ts` with unit tests; regenerated
    `content/seed/manifest.json` via `npm run db:checksum --workspace=@mandarin/backend`
    (`grammar-patterns.json` entries 73 → 153, new sha256); updated
    `apps/backend/scripts/verify/verify-seed-counts.ts` (`grammarHsk1To2` 68 → 148, manifest entry 153)
  - its tests and `tone-gate-drills-seed.test.ts`; added
    `src/modules/grammar/__tests__/grammar-level-query.test.ts` (AC11 level query); updated
    `tests/integration/grammar-seed.test.ts` floors; refreshed grammar counts in
    `docs/guides/data/seed-pipeline.md`, `docs/architecture.md`, and the pack README story table.
- Not done / limitations: no DB-backed integration run was performed (no reachable seeded test DB
  and no destructive DB commands were used); AC11 is covered by the fixture-backed controller →
  service → mocked-repository test plus the seeded-DB integration floors in `grammar-seed.test.ts`
  (skipped when no DB is reachable). No schema, migration, or route changes; no EXP-01 shortfall
  (148 reached exactly).
