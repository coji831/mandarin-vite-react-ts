---
purpose: "Story 28.9 — add the Character frequency index by migration, record the Core-300 as a query, and state the radical validation rule as it actually is"
status: planned
last-verified: 2026-12-14
type: story
---

# Story 28.9: Character Frequency Index, Core-300 Query, Radical Path

**Last Updated:** December 14, 2026

## Description

**As the** loop epics,
**I want** characters addressable by frequency and the Core-300 derivable by query,
**So that** frequency-ordered character sets are a query rather than a new table.

## Business Value

The epic's AC7 states that `Character` "carries `@@index([frequencyRank])`". Measured on 2026-12-14: it
does not. `Character`'s index block (`apps/backend/prisma/schema.prisma:244-249`) has no
`frequencyRank` entry, and the only such index in the schema is on `Word` (`:474`). The column exists
(`:215`) but its value is **derived from per-character word counts**
(`apps/backend/scripts/enrich/build-word-character-junction.ts:186-191`), so "frequency" here means word
coverage, not corpus text frequency — a distinction that has to survive in a comment or it will be
misread.

The radical half of the epic's boundary is in the same state. `content/seed/phase2/radicals.json` and
`content/radicals/index.json` hold **20** radicals, and "content-validated" keys off a single rule —
absence of an `hskCharacters` key — in `scripts/validate-radical-content.ts:11-23`. There is **no
Core-300 query anywhere**. The epic's "20 → 50 → 100" is 80 authored radical records, which is content
work this epic does not own; what it can own is the rule, the query and the index.

## Acceptance Criteria

- [ ] A migration adds `@@index([frequencyRank])` to `Character` and changes nothing else: no column, no
      constraint, no data rewrite. _Verify: the migration diff names exactly one index; the reversal is
      recorded._
- [ ] The Core-300 query text, its 300 rows and the planner's verdict are recorded in the verification
      artifact, and no Core-300 table or model is created. _Verify: the artifact holds the query and its
      output; `schema.prisma` gains no model._
- [ ] `Character.frequencyRank`'s derivation is stated next to the index (schema comment or the
      seed-pipeline guide table) as per-character word counts, not corpus frequency. _Verify: the
      sentence cites `apps/backend/scripts/enrich/build-word-character-junction.ts:186-191`._
- [ ] The radical validation rule is stated as it is — one rule, absence of `hskCharacters` — and the
      20-record set is recorded with the 50 and 100 counts marked as authored content beyond this epic.
      _Verify: the rule is quoted from `scripts/validate-radical-content.ts:11-23`; the artifact's
      deferral table records the 80 records as `deferred` to **EXP-01 — post-v1 content expansion
      (recorded 2026-12-14)**._
- [ ] If the radical rule changes, it changes in the script and the story records the new rule — no
      doc-only redefinition of "content-validated". _Verify: any change to the rule appears in the same
      commit as the script diff._
- [ ] The migration's duration on a seeded database is recorded, since `Character` is a 103,006-row
      table. _Verify: the timing line is in the artifact._

## Business Rules

1. **One index, one migration, no rewrite.** The column is populated; only its access path changes.
2. **Core-300 is a query, never a table.** A materialised set drifts from `frequencyRank` and becomes a
   second source.
3. **"Content-validated" means what the script does.** A stronger definition is a code change, not a
   wording change.
4. **Authoring 80 radicals and 127 grammar patterns is out of scope.** Both counts are recorded as
   `deferred` with receivers named — the 127 grammar patterns to **Epic 35 — HSK 1–2 grammar authoring**,
   the 80 radicals to **EXP-01 — post-v1 content expansion** (both recorded 2026-12-14); neither is
   asserted.
5. **D6 is settled: the index is in scope as one migration** (owner, 2026-12-14), and Core-300 stays a
   query — no table, no materialised set, no second source.

## Related Issues

- **Epic 28: HSK 1–2 + Top 200 Dataset** _(link to [`README.md`](README.md))_ (Parent)
- **Story 28.3: Recognition-Character Scope** _(link to [`story-28-3-recognition-character-scope.md`](story-28-3-recognition-character-scope.md))_ (Sibling — both read `CharacterHskLevel` and `frequencyRank`)
- **Story 28.10: The Seed-Count Gate** _(link to [`story-28-10-seed-count-gate.md`](story-28-10-seed-count-gate.md))_ (Sibling — both touch verification tooling)
- **Epic 35** (Receiver — HSK 1–2 grammar authoring including the 127 patterns, recorded 2026-12-14)
- **EXP-01** (Receiver — the 80 radical records, radicals 21–100, recorded 2026-12-14)
- **Epic 27** (Predecessor — the per-level character labels this index orders)
- **Epic 27-M1** (Retired predecessor — the radical expansion path was carried from there)

## Implementation Status

- **Status**: planned
- **PR**: TBD
- **Merge Date**: TBD
- **Key Commit**: TBD
