---
purpose: "Implementation record for story 28.7 — assert every GrammarPattern carries a non-null hskLevel at seed time and prove the existing hskLevel=1/2 filter through the grammarPatterns route"
status: completed
last-verified: 2026-12-15
type: story
---

# Implementation 28-7: Grammar Tagged HSK 1–2 and Queryable by Level

> **BR Reference:** [`docs/business-requirements/epic-28-hsk-dataset/story-28-7-grammar-hsk-tagging.md`](../../business-requirements/epic-28-hsk-dataset/story-28-7-grammar-hsk-tagging.md)
> **Last Updated:** December 15, 2026
> **Status:** Completed
> **Key Commit:** `fdc8b9a8` — feat(story-28-7): assert grammar hskLevel and level filter

## Technical Scope

Proof and regression cover, not new surface. The existing 21 `GrammarPattern` rows are already
HSK-tagged (measured: L1 8 · L2 8 · L3 2 · L4 3, 0 null) and the `hskLevel` filter already exists in
`grammar-nest.controller.ts`, `GrammarRepository.ts` and `GrammarService.ts`. This story adds a
seed-time assertion that fails on any null `hskLevel`, tightens the integration tests to require
non-null levels in 1–6 and pin filter correctness against the DB count, adds the unfiltered-listing
shape/order check, and adds the controller unit test for query-param coercion. No pattern is authored,
no endpoint is added, and no response shape changes.

**Files:**

- `apps/backend/prisma/seed.ts` — **update**: post-seed grammar aggregate adds `nullHskLevelCount`;
  logs `✅ Grammar hskLevel coverage OK: 0 null levels`, throws an `Error` when `> 0`; header comment
  lists the hskLevel coverage verification.
- `apps/backend/tests/integration/grammar-seed.test.ts` — **update**: "all seeded patterns" test
  requires a non-null `hskLevel` in 1–6; new test asserts zero null levels, level range 1–6 and the
  current split as floors (L1 ≥ 8 · L2 ≥ 8 · L3 ≥ 2 · L4 ≥ 3) summing to the row total.
- `apps/backend/tests/integration/grammar-api.test.ts` — **update**: `hskLevel=1` and `hskLevel=2`
  repository filter tests assert `total === prisma.grammarPattern.count({ where: { hskLevel: level } })`
  and `items.length === total`; new unfiltered-listing test asserts phase/sortOrder order and the
  summary shape keys against the DB rows.
- `apps/backend/src/modules/grammar/nest/__tests__/grammar-nest.controller.test.ts` — **NEW**: unit
  tests of `GrammarNestController.list` with a mocked `GrammarService` (hskLevel `"1"`→`1`, `"2"`→`2`,
  `search` trim, `phase`/`page`/`pageSize` coercion, 400/500 mapping).

## Implementation Details

### Seed-time assertion

```sql
SELECT
  (SELECT COUNT(*) FROM "GrammarPattern") AS "patternCount",
  (SELECT COUNT(*) FROM "GrammarExample") AS "exampleCount",
  (SELECT COUNT(*) FROM "GrammarPatternRelation") AS "relationCount",
  (SELECT COUNT(*) FROM "GrammarExample" e
    LEFT JOIN "GrammarPattern" p ON e."patternContentId" = p."content_id"
    WHERE p."content_id" IS NULL) AS "orphanCount",
  (SELECT COUNT(*) FROM "GrammarPattern" WHERE "hskLevel" IS NULL) AS "nullHskLevelCount"
```

```typescript
if (toNum(gc.nullHskLevelCount) > 0) {
  throw new Error(
    `GrammarPattern hskLevel coverage failed: ${toNum(gc.nullHskLevelCount)} pattern(s) have a null hskLevel`,
  );
}
console.log("  ✅ Grammar hskLevel coverage OK: 0 null levels\n");
```

The count checks stay informational (seed remains re-runnable); the zero-null check is the seed-time
assertion that throws.

### Q1 — measured coverage (before and after unchanged)

```sql
SELECT "hskLevel", COUNT(*)::int AS "patterns"
FROM "GrammarPattern"
GROUP BY "hskLevel"
ORDER BY "hskLevel" NULLS FIRST;
```

Result: L1 8 · L2 8 · L3 2 · L4 3 → **21 total, 0 null, L1–2 = 16**.

### Filter and unfiltered coverage

- Route key `grammarPatterns` = `/v1/grammar/patterns` (`packages/shared-constants/src/index.js:64`);
  controller `@Controller("v1/grammar/patterns")` `@Get()` `list()` coerces `hskLevel`/`phase`/`page`/
  `pageSize` with `Number(...)` and trims `search`.
- Integration tests assert `hskLevel=1` → 8 and `hskLevel=2` → 8 today, every item's `hskLevel`
  equals the requested level, and `total` equals `prisma.grammarPattern.count({ where: { hskLevel } })`
  (no hard-coded 21).
- The unfiltered listing was captured before and after the change: identical JSON, 21 items in
  phase asc / sortOrder asc order (`gr_0001` … `gr_0021`), summary shape
  `{id, name, structure, phase, hskLevel, sortOrder, exampleCount, previewExample}`. Raw snapshots
  live in the gitignored `verification-artifacts/epic-28-hsk-dataset.md` §28.7.

### D3 and the unsourced `70`

- **D3 (owner, 2026-12-14):** the 148 half is withdrawn from Epic 28 and recorded as `deferred` to
  **Epic 35 — HSK 1–2 grammar authoring (recorded 2026-12-14)**; this story authors no pattern.
- `70` has no source anywhere in the tree; it is recorded as unsourced and no test, label or doc uses
  it as a baseline.
- `git diff --exit-code -- content/seed/phase2/grammar-patterns.json` → exit 0 (empty).

## Architecture Integration

```
GET /v1/grammar/patterns?hskLevel=1
        ↓
GrammarNestController.list  (query string → Number coercion)
        ↓
GrammarService.listPatterns (validates 1–6, defaults page/pageSize)
        ↓
GrammarRepository.findPatterns (where.hskLevel = params.hskLevel; orderBy phase, sortOrder)
        ↓
Postgres GrammarPattern (21 rows; hskLevel asserted non-null at seed time)
```

No new module, endpoint, response shape or junction table. Dependent consumers: Story 28.10 asserts
the 16 L1–2 rows; Epic 35 receives the HSK 1–2 grammar authoring work.

## Technical Challenges & Solutions

None of note — the filter and route already existed; the work was the seed-time assertion and proof.

### Doc Truth-Check

- [x] Endpoints match `ROUTE_PATTERNS` in `packages/shared-constants/src/index.js` (path + verb copied verbatim) — no new endpoint: route key `grammarPatterns` = `/v1/grammar/patterns` from `packages/shared-constants/src/index.js:64`; controller `@Controller("v1/grammar/patterns")` `@Get()` `list()`
- [x] Feature/module/component names verified against `apps/backend/src/modules/` and `apps/frontend/src/features/` — `modules/grammar`: `GrammarNestController`, `GrammarService`, `GrammarRepository`
- [x] Data source (static JSON vs Postgres/API) matches the backing service/repository code — Postgres `GrammarPattern` via Prisma (`GrammarRepository`); the seed reads `content/seed/phase2/grammar-patterns.json` (unchanged)
- [x] All relative markdown links resolve
- [x] Last Updated / Last Update date is current (same commit as the edit)

> **Note:** PR / Merge Date stay literal `TBD` until the epic ships as one PR; Key Commit is backfilled from git history.

## Testing Implementation

| Check                                                                                                                               | Result                                     |
| ----------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ |
| `npx vitest run src/modules/grammar/nest/__tests__/grammar-nest.controller.test.ts`                                                 | 1 file, 6 tests passed, exit 0             |
| `npx vitest run --config vitest.integration.config.ts tests/integration/grammar-seed.test.ts tests/integration/grammar-api.test.ts` | 2 files, 25 tests passed, exit 0           |
| `npm run db:verify:pipeline:phase3 --workspace=@mandarin/backend`                                                                   | PASS 16/16, 0 failed, exit 0               |
| `git diff --exit-code -- content/seed/phase2/grammar-patterns.json`                                                                 | exit 0 (empty)                             |
| Q1 grammar level coverage                                                                                                           | 1:8, 2:8, 3:2, 4:3 — 21 total, 0 null      |
| Unfiltered before/after (`page=1&pageSize=100`)                                                                                     | identical JSON, 21 items, same order/shape |
