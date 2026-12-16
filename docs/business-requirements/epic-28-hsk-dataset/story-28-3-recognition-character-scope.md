---
purpose: "Story 28.3 — define the recognition-character set from the labels the tree carries, recording 371 as a syllabus target and 599 as the corpus state"
status: completed
last-verified: 2026-12-15
type: story
---

# Story 28.3: Recognition-Character Scope: 371 or 599

**Last Updated:** December 15, 2026

## Description

**As the** data owner,
**I want** the recognition set defined from the labels the tree actually carries,
**So that** "371 recognition characters" is never documented as a corpus state it never was.

## Business Value

The epic names "371 recognition characters". Measured on 2026-12-14, `CharacterHskLevel` labels
**2,971 characters** across a **103,006-row** character corpus, and **599 of those labels are L1–2**
(300 at L1, 299 at L2). `371` is the 2025 syllabus's cumulative L2 **recognition** figure
(`packages/shared-constants/src/hsk-word-counts.js:36`).

There is also no recognition flag to query. `Character` carries `hskLevel`
(`apps/backend/prisma/schema.prisma:264-271` block, model at `:227`), and the junction
`CharacterHskLevel` (model at `:527`) carries the per-level rows — so "a recognition character at HSK
1–2" is a query result, not a stored property. Writing the epic's 371 as if it were a seeded count
would be a doc-level fiction; writing it as a target for pruning would delete 228 real labels.

The 117-character shortfall against the syllabus's 3,088 ceiling, carried in from Epic 27, is restated
here and stays unfilled: naming a delta is this story's job, closing it is not.

## Acceptance Criteria

- [x] The L1–2 labelled character count is measured from `CharacterHskLevel` and recorded with its
      per-level split (599 = 300 + 299 today; 2,971 labels overall). _Verify: a query in the artifact;
      the per-level counts reproduce._
      _Verified: Q1 returned 1:300, 2:299, 3:300, 4:301, 5:300, 6:300, 7:1171 (total 2,971; L1–2 = 599) on both the before and after runs; artifact §28.3 and implementation doc record the SQL and result._
- [x] The set's size is stated as a **coverage floor of ≥371**, asserted over the **599** labelled L1–2
      characters (300 + 299 today; 2,971 labels overall), with no recognition column added — recognition
      is `CharacterHskLevel` / `Character.hskLevel`. _Verify: the D2 entry in [`README.md`](README.md)
      records the floor (owner, 2026-12-14); the artifact reports the measured count beside the floor._
      _Verified: D2 records floor ≥371 over the 599 labelled characters; artifact and impl doc print "syllabus 371 (2025 cumulative L2 recognition) vs corpus 599 labelled L1–2 (300 + 299)"; `git diff --exit-code -- apps/backend/prisma/schema.prisma` exited 0._
- [x] No character label is removed or added by this story: the per-level counts (300/299/300/301/300/
      300/1,171) are identical before and after. _Verify: before/after queries for all seven levels._
      _Verified: Q1 before and after returned identical per-level counts (no write was issued); `character-hsk-levels.json` diff empty._
- [x] "Recognition character" is defined in one sentence the rest of the epic uses — "a
      `CharacterHskLevel` row at L1 or L2" — with no recognition flag introduced. _Verify: the definition
      appears in the artifact and is quoted, not paraphrased, by 28.4._
      _Verified: definition sentence recorded in artifact §28.3 and impl doc ("A recognition character at HSK 1–2 is a `CharacterHskLevel` row at level 1 or 2 (`Character.hskLevel` mirrors it); there is no recognition flag and none is added."); no flag added._
- [x] The 117-character shortfall to 3,088 is restated with its receiver (EXP-01, post-v1 content
      expansion), not filled with synthetic rows. _Verify: the deferral row exists in the artifact; the
      `Character` count is unchanged._
      _Verified: deferral row "117-character shortfall against the 3,088 ceiling → EXP-01 — post-v1 content expansion" recorded; Q2 `Character` count = 103,006 unchanged._ _(Recorded 2026-12-15: the EXP-01 row in `docs/planning/epics-25-49.md` now names the 117-character shortfall.)_
- [x] The `Character.frequencyRank` derivation (per-character word counts, not corpus frequency) is noted
      where this story states the set, so "recognition" and "frequency" are not conflated. _Verify: one
      line in the artifact citing
      `apps/backend/scripts/enrich/build-word-character-junction.ts:186-191`._
      _Verified: derivation line recorded in artifact §28.3 and impl doc citing `apps/backend/scripts/enrich/build-word-character-junction.ts:186-191`._

## Business Rules

1. **371 is a syllabus label; 599 is the corpus state.** Print them as a pair, never one for the other.
2. **Recognition is a query over level labels today.** A new flag needs a consumer or it is a fourth
   layer of "how well the learner knows this character".
3. **Labels are not pruned to satisfy a target.**
4. **D2 is settled: a floor, and no new flag.** The requirement is ≥371, asserted over the 599 labelled
   characters, on 2026-12-14 by the owner. A recognition column is out of scope — one with no consumer
   would be a fourth "how well the learner knows this character" layer.

## Related Issues

- **Epic 28: HSK 1–2 + Top 200 Dataset** _(link to [`README.md`](README.md))_ (Parent)
- **Story 28.4: The 100-Character Writing Subset and Its Cited Source** _(link to [`story-28-4-writing-subset-source.md`](story-28-4-writing-subset-source.md))_ (Successor — the subset is drawn from this parent set)
- **Story 28.10: The Seed-Count Gate** _(link to [`story-28-10-seed-count-gate.md`](story-28-10-seed-count-gate.md))_ (Consumer — asserts the count)
- **Epic 27** (Predecessor — the per-level character labels and the 3,088 ceiling)

## As-built outcome (2026-12-14)

Measured against the seeded Postgres database on branch `epic-28-hsk-dataset`:

- Q1 over `CharacterHskLevel`: **2,971 labels** — L1 300 · L2 299 · L3 300 · L4 301 · L5 300 · L6 300 ·
  L7 1,171; **L1–2 = 599** (300 + 299). Before and after runs identical (no write issued).
- Q2 `Character` = **103,006** (unchanged).
- Pair: **syllabus 371 (2025 cumulative L2 recognition)** vs **corpus 599 labelled L1–2 (300 + 299)**;
  D2 floor **≥371** over the 599 labelled characters, no recognition column added (schema diff empty).
- Definition recorded verbatim: a recognition character at HSK 1–2 is a `CharacterHskLevel` row at level 1
  or 2 (`Character.hskLevel` mirrors it); there is no recognition flag and none is added.
- `Character.frequencyRank` derived from per-character word counts
  (`apps/backend/scripts/enrich/build-word-character-junction.ts:186-191`).
- 117-character shortfall against the 3,088 ceiling remains deferred to **EXP-01 — post-v1 content
  expansion**.

## Implementation Status

- **Status**: completed
- **PR**: #70
- **Merge Date**: 2026-12-14
- **Key Commit**: `73ca85f5` — docs(story-28-3): record recognition character scope and floor
