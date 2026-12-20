---
purpose: "Story 28.7 — assert that the existing grammar patterns are HSK-tagged and queryable by level, and settle the 148 question instead of inheriting it"
status: completed
last-verified: 2026-12-15
type: story
---

# Story 28.7: Grammar Tagged HSK 1–2 and Queryable by Level

**Last Updated:** December 15, 2026

## Description

**As an** HSK 1–2 learner,
**I want** the grammar patterns that exist to be filterable by level,
**So that** a practice surface can present them in order without inventing the set.

## Business Value

The epic's boundary says "Grammar tagged to HSK 1-2 (70 → 148 structures) over the existing
`GrammarPattern` rows", and its AC4 says "148 grammar patterns are tagged HSK 1-2 and are queryable by
level". Measured on 2026-12-14: `GrammarPattern` (`apps/backend/prisma/schema.prisma:935-957`) holds
**21 rows**, already HSK-tagged — **L1 8 · L2 8 · L3 2 · L4 3** — seeded from
`content/seed/phase2/grammar-patterns.json` and served by the `grammar` module through the
`grammarPatterns` route (`packages/shared-constants/src/index.js:64`).

`70` has **no source anywhere in the tree**. `148` appears only in epic text — in this epic and twice in
`epic-35.md` (its boundary bullet and AC4), where it is also an acceptance criterion. So "70 → 148" is not
a reconciliation with a stale number; it is a request to author ~127 new patterns, which the same epic
forbids with its sentence "It adds no new learning content".

That contradiction was D3. **The owner settled it on 2026-12-14:** the story is the tagging and
level-query half — 21 rows, proven queryable — and the 148 half is withdrawn from this epic and recorded
as `deferred` to Epic 35 — HSK 1–2 grammar authoring (recorded 2026-12-14). The story keeps both halves
visible so the recorded boundary is legible, not so the choice can be re-made.

## Acceptance Criteria

- [x] Every `GrammarPattern` row carries a non-null `hskLevel`, asserted at seed time. _Verify: the
      assertion runs over the seeded table and reports zero null levels; today the split is L1 8 · L2 8 ·
      L3 2 · L4 3._
      _Verified: `prisma/seed.ts` post-seed aggregate carries `nullHskLevelCount`, logs `✅ Grammar hskLevel coverage OK: 0 null levels` and throws when `> 0`; Q1 against the seeded DB returned 1:8, 2:8, 3:2, 4:3 with 0 null; `grammar-seed.test.ts` asserts zero null levels and levels in 1–6 (25 integration tests passed)._
- [x] The HSK 1–2 subset is queryable by level through the existing endpoint, proven by a test: a request
      filtered to `hskLevel=1` returns only L1 patterns, and `hskLevel=2` only L2. The filter already
      exists server-side (`apps/backend/src/modules/grammar/nest/grammar-nest.controller.ts:43-55`,
      `repositories/GrammarRepository.ts:108-109`), so this AC is proof and regression cover, not new
      surface. _Verify: the route key `grammarPatterns` and its path are copied from
      `packages/shared-constants/src/index.js:64`; the test's assertions are recorded in the artifact._
      _Verified: route key `grammarPatterns` = `/v1/grammar/patterns` (`packages/shared-constants/src/index.js:64`); `grammar-api.test.ts` `hskLevel=1` and `hskLevel=2` tests assert `total === prisma.grammarPattern.count({ where: { hskLevel: level } })`, `items.length === total`, every item `hskLevel === level` (8 each today); `grammar-nest.controller.test.ts` asserts `"1"`→1 and `"2"`→2 coercion (6 tests passed); assertions recorded in artifact §28.7._
- [x] The unfiltered listing is unchanged by this story: 21 patterns, same order, same payload shape.
      _Verify: a before/after comparison of the unfiltered response is recorded in the artifact._
      _Verified: unfiltered `page=1&pageSize=100` snapshot captured before and after the change is identical JSON (`UNFILTERED_IDENTICAL = True`): 21 items `gr_0001`…`gr_0021` in phase/sortOrder order, summary keys `{id,name,structure,phase,hskLevel,sortOrder,exampleCount,previewExample}`; recorded in artifact §28.7 and asserted by the new unfiltered integration test._
- [x] The 148 question is **closed by D3**, not inherited: the epic's AC4 is re-bound to "the existing 21
      patterns are tagged and queryable by level", the 148 is withdrawn from this epic and recorded as
      `deferred` to **Epic 35 — HSK 1–2 grammar authoring (recorded 2026-12-14)**, and this story authors
      no pattern. _Verify: the D3 entry in [`README.md`](README.md), epic AC4 and Epic 35's
      `## Incoming from Epic 28` section agree; `grammar-patterns.json` is unchanged._
      _Verified: D3 entry at BR README line 360 and Epic 35's `## Incoming from Epic 28 (recorded 2026-12-14)` agree on the 21 measured rows and `deferred` authoring; `git diff --exit-code -- content/seed/phase2/grammar-patterns.json` exited 0 (empty); no pattern authored._
- [x] The `70` figure is recorded as unsourced, and no test, label or doc uses it as a baseline.
      _Verify: a grep for `70` in grammar contexts returns only this record._
      _Verified: `70` has no source in the tree; recorded as unsourced in artifact §28.7 and the implementation doc; a grep over `apps/backend/src/modules/grammar` and the grammar tests returned no baseline use of `70` (only `entityId` substrings such as `ch_20070` in the JSON)._
- [x] Epic 35's AC4 ("a learner cannot be given a 148-level pattern before a 70-level one") carries the
      same stale premise, and it is corrected by the dated measured-premise block added to
      `docs/planning/epics/epic-35.md` on 2026-12-14 (the 21 measured rows, the D3 withdrawal and the
      `deferred` record), not by an edit to this story. _Verify: the block exists in `epic-35.md` with
      the 2026-12-14 date and the evidence path._
      _Verified: `docs/planning/epics/epic-35.md:10-19` carries the measured-premise block dated 2026-12-14 with the 21 measured rows (L1 8 · L2 8 · L3 2 · L4 3), the D3 withdrawal and the `deferred` record; evidence path `content/seed/phase2/grammar-patterns.json` cited, and `## Incoming from Epic 28 (recorded 2026-12-14)` at line 88._

## Business Rules

1. **Tag the rows that exist; authoring is a different epic.** A dataset epic asserts; it does not write
   curriculum.
2. **The level filter is additive.** No new endpoint, no changed response shape, no new module.
3. **A number with no source is removed, not re-based.** `70` is removed; `148` is withdrawn by D3 and
   recorded as `deferred`.
4. **D3 is settled: the 148 is withdrawn from this epic** (owner, 2026-12-14) and recorded as `deferred`
   to Epic 35 — HSK 1–2 grammar authoring (recorded 2026-12-14) — not re-based, not authored here, and
   not re-opened by a story.

## Related Issues

- **Epic 28: HSK 1–2 + Top 200 Dataset** _(link to [`README.md`](README.md))_ (Parent)
- **Story 28.10: The Seed-Count Gate** _(link to [`story-28-10-seed-count-gate.md`](story-28-10-seed-count-gate.md))_ (Consumer — asserts the L1–2 grammar count)
- **Epic 35** _(link to [Incoming from Epic 28](../../planning/epics/epic-35.md#incoming-from-epic-28-recorded-2026-12-14))_ (Receiver — HSK 1–2 grammar authoring, recorded 2026-12-14; composes grammar in level order)
- **EXP-01** (Post-v1 expansion — HSK 3–4 band grammar authoring)

## As-built outcome (2026-12-14)

Measured against the seeded Postgres database on branch `epic-28-hsk-dataset`:

- Q1 (grammar level coverage): **L1 8 · L2 8 · L3 2 · L4 3** — 21 total, **0 null**, L1–2 = 16
  (before and after the change).
- Seed-time assertion: `prisma/seed.ts` post-seed aggregate includes `nullHskLevelCount`; logs
  `✅ Grammar hskLevel coverage OK: 0 null levels` and throws when `> 0`.
- Filter proof: `hskLevel=1` → 8 items, `hskLevel=2` → 8 items; each test asserts `total ===
prisma.grammarPattern.count({ where: { hskLevel } })`, `items.length === total`, and every item's
  `hskLevel` matches. Controller unit test asserts `"1"`→`1` and `"2"`→`2` coercion.
- Unfiltered before/after: identical JSON — 21 items in phase/sortOrder order, same summary shape.
- `content/seed/phase2/grammar-patterns.json` unchanged (`git diff --exit-code` exit 0); no pattern
  authored. `db:verify:pipeline:phase3` PASS 16/16.
- `70` recorded as unsourced; the 148 half is withdrawn by D3 and recorded as `deferred` to **Epic 35 —
  HSK 1–2 grammar authoring (recorded 2026-12-14)**. No new endpoint: route key `grammarPatterns` =
  `/v1/grammar/patterns` from `packages/shared-constants/src/index.js:64`.

## Implementation Status

- **Status**: completed
- **PR**: #70
- **Merge Date**: 2026-12-14
- **Key Commit**: `2ee96026` — feat(story-28-7): assert grammar hskLevel and level filter
