---
purpose: "How to verify a dataset claim against the corpus — measure before quoting a syllabus, prove coverage with a fail-verdict check, and prove the gate with a negative fixture"
status: active
last-verified: 2026-12-18
type: guide
---

# HSK Dataset Verification

**Category:** Data Verification
**Last Updated:** December 18, 2026
**Difficulty:** Intermediate

## Problem

A syllabus label is not a corpus state. Epic 28's requirements named "500 HSK 1–2 words", "371
recognition characters", "148 grammar structures", a "59-phoneme" layer formed by dropping `io`, and
a `Character` frequency index. Measured against the seeded tree on 2026-12-14: 500 and 371 were the 2025
syllabus's cumulative L2 values quoted as if the corpus held them, while the corpus already held **1,261
`WordHskLevel` junction rows at L1–2 (1,244 distinct words)** and **599 labelled L1–2 characters (of
2,971)**; `io` had never been a `PinyinPhoneme` row; `audio_asset_uri` existed nowhere; `Character`
carried no `@@index([frequencyRank])`; and `verify-seed-counts` asserted none of the five counts and read
no manifest. Worst of all, the seed pipeline verified foreign keys, pair uniqueness and sequence order
but **not coverage** — a word could lose every constituent character and the pipeline stayed green,
because the only signal was a build-time warning no gate reads.

## Solution

**1. Measure the corpus before quoting a syllabus, and record the pair.** Write both numbers on one line
so neither is quoted for the other: `syllabus 500 (2025 cumulative L2) vs corpus 1,261 junction rows /
1,244 distinct words`; `syllabus 371 vs corpus 599 labelled L1–2 (300 + 299)`. A contested requirement
becomes a **coverage floor** (`≥500`, `≥371`) asserted over the corpus set that exists, never an exact
target that invites pruning real tags. Record the no-pruning proof beside it (table totals + an empty
`git diff -- content/`).

**2. Prove coverage with a fail-verdict check in the verify path, not a warning.** The pure helper
`checkHskWordCharacterCoverage` (`apps/backend/scripts/verify/word-character-coverage.ts`,
`HSK_COVERAGE_FLOOR = 500`) returns `{ ok, coveredWords, unlinkedWordIds, unresolvedWordIds, failures }`;
`verify-pipeline.ts` Phase 3 calls it as `P3: HSK 1-2 word→character coverage`, prints the counts and
calls `fail(3, …)` — which exits 1. The verdict is **FAIL** on any violation, so no promotion story is
needed. Prove the check is not a no-op on a fixture: a word with zero `WordCharacter` rows and a word
whose glyph does not resolve both return `ok=false` with the word named.

**3. Prove the data gate with a negative fixture or a rolled-back mutation.** `verify-seed-counts.ts`
accepts `--actual <path>` to read a JSON snapshot (`{ tables, dataset }`) instead of querying Prisma;
the reduced fixture (`scripts/__tests__/fixtures/verify-seed-counts.reduced.json`, handwritingSubset 99)
exits 1 with `❌ Character isHskHandwritingSubset 99 (expected 100, diff -1)`. For invariants that are
only expressible in SQL (the Top 200 ranks: min 1, max 200, 200 distinct, no null), mutate inside
`BEGIN … ROLLBACK` — set one rank null, then duplicate one — and watch the check fire before the rollback
restores the row. Expectations are literals in code; never derive them from the manifest or the seed
files.

**4. The manifest is the record, not the truth — and `{entries, sha256}` cannot carry filtered counts.**
`content/seed/manifest.json` stores one `{ entries, sha256 }` pair per phase-2 file, so it can agree on
the three file-representable counts (59 phonemes, 100 writing flags, 200 ranks) and the grammar-patterns
total (21 at the 2026-12-14 measurement; **153 / 148 HSK 1–2 after Epic 35's authoring, 2026-12-18**),
but not on the filtered ones (1,244-of-11,042 coverage; 16-of-21 grammar then — 148-of-153 now). The checksum
generator in `verify-pipeline.ts` computes `const entries = Array.isArray(data) ? data.length : 0`, so
an object-rooted seed file (`character-tags.json`, `word-tags.json`, `quiz-formats.json`,
`grammar-patterns.json`, `chengyu.json`) is recorded as `entries: 0` on any `db:checksum` run: the
committed manifest is **hand-restored** after one, and the defect is a recorded carry-forward (architect
question), not something the gate depends on.

**5. A pure-addition seed change: data file, authoring source, manifest sha, file guard.** The nine
phoneme rows (initials `c`, `s`, `z`; finals `er`, `üan`, `ün`, `ueng`, `ê`, `-i`) were added to both
`content/seed/phase2/pinyin-phonemes.json` and its authoring source `content/pinyin/pinyin.json`, with
the manifest entry updated to `entries: 59` and its sha256, and a file-only guard test
(`apps/backend/tests/integration/pinyin-phonemes-seed.test.ts`: 59 total, 21 initials / 38 finals, `io`
absent, ids unique). `PinyinSyllable` (2,045 rows) was **measured, not regenerated**: the added
phonemes' parity was queried (c/s/z 85 each; er/üan/ün 5 each; -i/ueng/ê 0) and the syllable file's diff
is empty.

**6. Schema index migration by hand-written SQL, proven on the catalogue.** `prisma migrate dev` refuses
on this repository, so the one schema change is
`apps/backend/prisma/migrations/20261214120000_add_character_frequency_rank_index/migration.sql`:
`CREATE INDEX "Character_frequencyRank_idx" ON "Character"("frequencyRank");` — additive only, no
column or rewrite, with the `DROP INDEX` reversal in a comment. A read-only DB test asserts the index
through `pg_indexes`, and the Core-300 set is a **query** recorded in the verification artifact, proven
by `EXPLAIN (ANALYZE, BUFFERS)` choosing `Index Scan using "Character_frequencyRank_idx"` — never a
table.

## Trade-offs

- A per-file `{ entries, sha256 }` manifest cannot prove filtered subsets; teaching the checksum
  generator to emit filtered counts is the recorded architect question, and the manifest is hand-restored
  after any checksum run until the `entries: 0` defect is fixed.
- The artifact-only stories prove by query against a **seeded** database; the committed record is the
  story implementation doc, and re-running the queries needs a seeded database.
- A coverage floor tolerates the corpus growing but cannot by itself detect pruning above the floor; the
  table totals and the empty `content/` diff are the companion check.
- Adding rows is reversible only by removing them from the data file and re-seeding; the syllable table
  is deliberately left untouched because it is regenerated, not hand-edited.

## Where it lives

- Verify path: `apps/backend/scripts/verify/word-character-coverage.ts`,
  `apps/backend/scripts/verify/verify-pipeline.ts` (Phase 3), `apps/backend/scripts/verify/verify-seed-counts.ts`
- Tests: `apps/backend/scripts/__tests__/word-character-coverage.test.ts`,
  `apps/backend/scripts/__tests__/verify-seed-counts.test.ts`,
  `apps/backend/tests/integration/pinyin-phonemes-seed.test.ts`,
  `apps/backend/tests/integration/character-frequency-index.test.ts`
- Data: `content/seed/phase2/pinyin-phonemes.json`, `content/pinyin/pinyin.json`,
  `content/seed/manifest.json`, `content/seed/phase2/character-tags.json`, `content/seed/phase2/word-tags.json`
- Migration: `apps/backend/prisma/migrations/20261214120000_add_character_frequency_rank_index/migration.sql`
- Docs: `docs/guides/data/seed-pipeline.md`, `docs/issue-implementation/epic-28-hsk-dataset/README.md`
- Evidence: `verification-artifacts/epic-28-hsk-dataset.md`
