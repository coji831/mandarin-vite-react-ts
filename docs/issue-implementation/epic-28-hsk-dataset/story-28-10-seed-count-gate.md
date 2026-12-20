---
purpose: "Implementation record for story 28.10 — the seed-count gate: five dataset counts, manifest agreement, a real exit code, and a reduced fixture that proves a failing count exits non-zero"
status: completed
last-verified: 2026-12-14
type: story
---

# Implementation 28-10: The Seed-Count Gate — Five Counts and a Negative Test

> **BR Reference:** [`docs/business-requirements/epic-28-hsk-dataset/story-28-10-seed-count-gate.md`](../../business-requirements/epic-28-hsk-dataset/story-28-10-seed-count-gate.md)
> **Last Updated:** December 14, 2026
> **Status:** Completed
> **Key Commit:** `883fa6e3` — feat(story-28-10): add five dataset counts to seed-count gate

## Technical Scope

`apps/backend/scripts/verify/verify-seed-counts.ts` was refactored into a pure evaluator plus an
`isMain`-guarded CLI, packaged as `db:verify:counts`, and extended with the five dataset assertions
and the manifest agreement. The 26 unfiltered table totals keep their literals except
`PinyinPhoneme: 50 → 59` (Story 28.8). The checksum generator (`verify-pipeline.ts`) is unchanged.

**Files:**

- `apps/backend/scripts/verify/verify-seed-counts.ts` — **update**: exports `EXPECTED_TABLE_COUNTS`,
  `EXPECTED_DATASET_COUNTS`, `EXPECTED_MANIFEST_ENTRIES` and the pure `evaluateSeedCounts`; lazy
  Prisma import in the CLI collector; `--actual <path>` snapshot seam; `process.exitCode` from the
  verdict.
- `apps/backend/scripts/__tests__/verify-seed-counts.test.ts` — **NEW**: 11 unit tests over the pure
  evaluator (passing snapshot, each of the five counts reduced, manifest disagreement, missing entry).
- `apps/backend/scripts/__tests__/fixtures/verify-seed-counts.reduced.json` — **NEW**: full `--actual`
  snapshot with `dataset.handwritingSubset: 99` as the one reduced count.
- `apps/backend/package.json` — **update**: `"db:verify:counts": "npx tsx scripts/verify/verify-seed-counts.ts"`.
- `content/seed/manifest.json` — **update**: added `phase2["grammar-patterns.json"] = { entries: 21, sha256: "3531b7a0…6933" }`; corrected the stale `quiz-formats.json` sha256 surfaced by the `db:checksum` re-run.
- `docs/guides/data/seed-pipeline.md` — **update**: runbook now names `db:verify:counts` and the
  five dataset counts + manifest-agreement scope.
- `docs/issue-implementation/epic-28-hsk-dataset/story-28-10-seed-count-gate.md` — **NEW**: this record.
- `docs/business-requirements/epic-28-hsk-dataset/story-28-10-seed-count-gate.md` — **update**: closed
  with as-built outcome.

## Implementation Details

### Evaluator contract

```ts
export function evaluateSeedCounts(
  actual: SeedCountsSnapshot,
  manifest: SeedManifest,
): { ok: boolean; lines: string[]; failures: string[] };
```

`SeedCountsSnapshot = { tables: Record<string, number>; dataset: SeedDatasetCounts }` with
`SeedDatasetCounts` carrying `phonemeTotal`, `phonemeInitials`, `phonemeFinals`,
`handwritingSubset`, `casualSpokenRank`, `hskCoverageWords`, `hskCoverageUnlinked`,
`hskCoverageUnresolved`, `grammarHsk1To2`, `grammarNullHskLevel`. The evaluator has no Prisma or
filesystem import; the CLI reads the manifest from disk (resolved via `import.meta.url` to repo root
`content/seed/manifest.json`) and either queries Prisma or reads the `--actual` snapshot.

```ts
export const EXPECTED_TABLE_COUNTS: Record<string, number> = {
  // 25 unchanged literals + PinyinPhoneme: 59 (was 50 in 28.8)
};
export const EXPECTED_DATASET_COUNTS = {
  phonemeTotal: 59,
  phonemeInitials: 21,
  phonemeFinals: 38,
  handwritingSubset: 100,
  casualSpokenRank: 200,
  hskCoverageFloor: 500,
  grammarHsk1To2: 16,
  grammarNullHskLevel: 0,
} as const;
export const EXPECTED_MANIFEST_ENTRIES: Record<string, number> = {
  "pinyin-phonemes.json": 59,
  "character-tags.json": 100,
  "word-tags.json": 200,
  "grammar-patterns.json": 21,
};
```

### The five dataset assertions (named lines)

| #   | Named line(s)                                                              | Prisma query                                                                                                          | Expectation                             |
| --- | -------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| 1   | `PinyinPhoneme total` / `PinyinPhoneme initials` / `PinyinPhoneme finals`  | `pinyinPhoneme.count()`, `count({ where: { phonemeType: "initial" } })`, `count({ where: { phonemeType: "final" } })` | 59 / 21 / 38                            |
| 2   | `Character isHskHandwritingSubset`                                         | `character.count({ where: { isHskHandwritingSubset: true } })`                                                        | 100                                     |
| 3   | `Word casualSpokenRank non-null`                                           | `word.count({ where: { casualSpokenRank: { not: null } } })`                                                          | 200                                     |
| 4   | `HSK 1-2 word→character coverage … (floor ≥500; unlinked 0, unresolved 0)` | `checkHskWordCharacterCoverage` from `word-character-coverage.ts` over fetched HSK 1–2 sets                           | covered ≥ 500, unlinked 0, unresolved 0 |
| 5   | `GrammarPattern HSK 1-2` / `GrammarPattern hskLevel null`                  | `grammarPattern.count({ where: { hskLevel: { in: [1, 2] } } })`, `count({ where: { hskLevel: null } })`               | 16 / 0                                  |

The live run also prints `ℹ️  HSK 1-2 coverage detail: covered 1244 / distinct 1244 distinct words / 1261 junction rows`.

### Manifest agreement and exclusions

`evaluateSeedCounts` asserts `manifest.phase2["pinyin-phonemes.json"].entries === 59`,
`["character-tags.json"].entries === 100`, `["word-tags.json"].entries === 200` and
`["grammar-patterns.json"].entries === 21`; a mismatch or missing entry is a ❌ line and failure. The
two filtered counts — the HSK 1–2 coverage figure and the 16-of-21 grammar subset — are **excluded**:
the manifest records only a per-file `{ entries, sha256 }` pair. This is the open implementation
question for the architect (BR Business Rule 6) and is stated in the script header.

## Architecture Integration

```
verify-seed-counts.ts
  ├─ pure evaluateSeedCounts(actual, manifest) ← unit tests / --actual fixture
  ├─ CLI: lazy import ../client.js → Prisma counts (26 tables + 5 dataset counts)
  │       └─ checkHskWordCharacterCoverage (word-character-coverage.ts, 28.2)
  └─ reads content/seed/manifest.json (phase2 {entries, sha256})
        ↓
process.exitCode = result.ok ? 0 : 1
```

No API, schema, seed file or gate table changes. `db:verify:counts` is a workspace script, not a
numbered gate and not a solar command; `check:solar-parity` is unchanged.

## Technical Challenges & Solutions

```text
Problem: `npm run db:checksum` zeroes every object-rooted phase-2 file (entries: 0) and adds
chengyu.json with 0 entries; it also surfaced that the committed manifest's quiz-formats.json
sha256 (7244e453…) no longer matched the file (actual 7a582760…).
Solution: recorded the checksum run's diff in artifact §28.10, restored the manifest, hand-applied
only the grammar-patterns.json entry (21, sha256 3531b7a0…) and corrected quiz-formats.json's sha256
to the file's actual hash. Every manifest sha256 was then re-verified against its file (0 mismatches,
no entries: 0). The generator itself is unchanged (epic risk).
```

```text
Problem: the live seeded dev DB has 12 User rows against the expected 2 (Epic 27 carry-forward).
Solution: recorded as pre-existing, not fixed — the live run exits 1 solely on that line while all
25 other tables, the five dataset lines and the four manifest lines print ✅.
```

### Doc Truth-Check

- [x] Endpoints match `ROUTE_PATTERNS` in `packages/shared-constants/src/index.js` — no endpoint touched
- [x] Feature/module/component names verified against `apps/backend/src/modules/` and `apps/frontend/src/features/` — no module/feature change; `checkHskWordCharacterCoverage` in `apps/backend/scripts/verify/word-character-coverage.ts`; Prisma models `PinyinPhoneme`, `Character`, `Word`, `GrammarPattern` in `apps/backend/prisma/schema.prisma`
- [x] Data source (static JSON vs Postgres/API) matches the backing service/repository code — Prisma queries against Postgres via `apps/backend/scripts/client.ts`; manifest read from `content/seed/manifest.json`
- [x] All relative markdown links resolve
- [x] Last Updated / Last Update date is current (same commit as the edit)

> **Note:** PR / Merge Date stay literal `TBD` until the epic ships as one PR; Key Commit is backfilled from git history.

## Testing Implementation

| Check                                                                                                                           | Result                                                                                                                            |
| ------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `npx vitest run scripts/__tests__/verify-seed-counts.test.ts` (from `apps/backend`)                                             | 1 file, 11 tests passed, exit 0                                                                                                   |
| `npm run db:verify:counts --workspace=@mandarin/backend`                                                                        | exit 1 — only pre-existing `❌ User 12 (expected 2, diff 10)`; 25/26 tables + all five dataset lines + all four manifest lines ✅ |
| `npm run db:verify:counts --workspace=@mandarin/backend -- --actual scripts/__tests__/fixtures/verify-seed-counts.reduced.json` | exit 1 — `❌ Character isHskHandwritingSubset 99 (expected 100, diff -1)`                                                         |
| `npm run db:verify:pipeline:phase3 --workspace=@mandarin/backend`                                                               | PASS 16/16, 0 failed, exit 0                                                                                                      |
| `npm run typecheck --workspace=@mandarin/backend`                                                                               | exit 0                                                                                                                            |
| `npm run lint --workspace=@mandarin/backend`                                                                                    | exit 0                                                                                                                            |
| `npm run check:doc-links` / `check:system-map` / `check:gate-liveness` / `check:solar-parity`                                   | see artifact §28.10                                                                                                               |

The unit tests cover: a passing snapshot with all 26 tables at their literals (including
`PinyinPhoneme: 59`), all dataset counts healthy and manifest entries agreeing → `ok: true`; reducing
`handwritingSubset` (99), `casualSpokenRank` (199), `phonemeTotal` (58), `phonemeInitials` (20),
`phonemeFinals` (37), `hskCoverageWords` (499), `hskCoverageUnlinked` (1), `hskCoverageUnresolved` (1),
`grammarHsk1To2` (15), `grammarNullHskLevel` (1) → `ok: false` with the failure naming the count; and a
manifest disagreement (`pinyin-phonemes.json` entries 50) plus a missing entry → `ok: false`.
