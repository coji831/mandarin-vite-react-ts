---
purpose: "Story 28.10 — make the seed-count verifier assert the five dataset counts, reachable from package.json, with a negative test and a manifest entry"
status: completed
last-verified: 2026-12-15
type: story
---

# Story 28.10: The Seed-Count Gate: Five Counts and a Negative Test

**Last Updated:** December 15, 2026

## Description

**As the** owner of the data gate,
**I want** one verifier that fails when any dataset count regresses, proven by a deliberate reduction,
**So that** the dataset cannot silently shrink between seeds.

## Business Value

The epic's AC5 is the acceptance criterion that makes the other six durable.

Measured on 2026-12-14, the gate it names does not exist in the form the epic assumes.
`apps/backend/scripts/verify/verify-seed-counts.ts` exists, but it has **no npm script** (it is invoked
as `npx tsx scripts/verify/verify-seed-counts.ts`), it asserts **26 unfiltered table totals**
(`:14-41`), and **none of this epic's five counts** — grammar rows, the 100 writing flags, the 200
casual ranks, HSK 1–2 coverage, the 59 phonemes — is among them.

The epic also assumes the script reads a seed manifest. It reads **none**: it queries Prisma against
in-memory literals. A manifest does exist — `content/seed/manifest.json`, written by
`verify-pipeline.ts:971-1039` and refreshed by `npm run db:checksum` — but it **lacks
`grammar-patterns.json`**, so "seed manifest updated so `verify-seed-counts` fails when any of these
counts regresses" describes a chain with two missing links.

This story closes both: five literals with a fixture that proves they can fail, and a manifest that
agrees with them wherever a per-file `{entries, sha256}` record can carry the count.

## Acceptance Criteria

- [x] `verify-seed-counts` is reachable from a packaged script, and the script's exit code is its
      verdict. _Verify: the exact script name and command are recorded in the artifact; a failing run
      exits non-zero._
      _Verified: `apps/backend/package.json` adds `"db:verify:counts": "npx tsx scripts/verify/verify-seed-counts.ts"` (run: `npm run db:verify:counts --workspace=@mandarin/backend`); the CLI sets `process.exitCode = result.ok ? 0 : 1`. The reduced-fixture run printed `❌ Some counts differ!` and exited 1; the live run exited 1 on the pre-existing `User` 12-vs-2 mismatch. Artifact §28.10 records both runs._
- [x] It asserts the five counts: 59 `PinyinPhoneme` rows (21 initials + 38 finals), 100
      `isHskHandwritingSubset` flags, 200 non-null `casualSpokenRank` values, the HSK 1–2 coverage
      figure from 28.2 measured against its ≥500 floor, and the 16 HSK 1–2 `GrammarPattern` rows
      (L1 8 + L2 8 of the 21). _Verify: each assertion is a named line in the script and appears in the
      artifact._
      _Verified: `evaluateSeedCounts` emits named lines — `PinyinPhoneme total/initials/finals`, `Character isHskHandwritingSubset`, `Word casualSpokenRank non-null`, `HSK 1-2 word→character coverage … (floor ≥500; unlinked 0, unresolved 0)`, `GrammarPattern HSK 1-2`, `GrammarPattern hskLevel null`. The live DB printed all eight lines ✅ (59/21/38, 100, 200, 1,244 covered, 16 and 0); artifact §28.10 quotes them._
- [x] A negative test reduces one count in a fixture and expects a non-zero exit; the fixture and the
      output are recorded. _Verify: the reduced count, the expected message and the exit code are in the
      artifact._
      _Verified: `apps/backend/scripts/__tests__/fixtures/verify-seed-counts.reduced.json` reduces `handwritingSubset` to 99; `npm run db:verify:counts --workspace=@mandarin/backend -- --actual scripts/__tests__/fixtures/verify-seed-counts.reduced.json` printed `❌ Character isHskHandwritingSubset 99 (expected 100, diff -1)` and exited 1. Unit tests `verify-seed-counts.test.ts` (11 passed) reduce each of the five counts and a manifest entry._
- [x] `content/seed/manifest.json` gains a `grammar-patterns.json` entry, and the verifier's counts agree
      with the manifest's entries for the counts a per-file record can carry — the 59 phonemes
      (`pinyin-phonemes.json`), the 100 flags (`character-tags.json`) and the 200 ranks
      (`word-tags.json`); a disagreement fails rather than passing silently. The two filtered counts — the
      1,261-of-11,042 HSK 1–2 coverage figure from 28.2 and the 16-of-21 grammar subset — are **not**
      file-representable, because the manifest records only a per-file `{entries, sha256}` pair, so they
      are excluded from the agreement clause and recorded as an open implementation question in Business
      Rules. _Verify: `npm run db:checksum` is re-run, the diff is recorded, and the agreement check is
      named with its three file-representable counts and the two exclusions beside it._
      _Verified: manifest `phase2["grammar-patterns.json"] = { entries: 21, sha256: "3531b7a0700c4fab464f8c904f0db8d1612d2a84982d4c11156b57c2b2086933" }` (sha256 of exact file bytes); `npm run db:checksum --workspace=@mandarin/backend` was run once, its diff recorded in artifact §28.10, then object-rooted entries restored (character-tags 100, word-tags 200, quiz-formats 40, grammar-patterns 21) with the surfaced stale `quiz-formats.json` sha corrected to the file's actual hash; all manifest sha256 values verified against their files (0 mismatches). `evaluateSeedCounts` asserts pinyin-phonemes 59, grammar-patterns 21, character-tags 100 and word-tags 200; the two filtered counts are excluded and the architect question is in the script header and artifact §28.10._
- [x] The 26 existing unfiltered table totals keep their current expectations; no unrelated total is
      re-baselined in this story, and a pre-existing failure is recorded as pre-existing rather than
      "fixed". _Verify: the before/after run of the script is quoted in the artifact._
      _Verified: 25 literals unchanged; `PinyinPhoneme: 50 → 59` only; the live run shows 25 table totals ✅ and the pre-existing `❌ User 12 (expected 2, diff 10)` unchanged (not fixed). Before/after script output quoted in artifact §28.10._
- [x] The gate's database requirement is stated: it queries Prisma, so it runs only with a seeded
      database, and the two counts that were waiting on D1 and D3 now carry their settled expectations
      (coverage against the ≥500 floor; 16 HSK 1–2 grammar rows). _Verify: one line in the script header
      and one row in the artifact._
      _Verified: header comment of `verify-seed-counts.ts` states the seeded-database requirement, the five settled expectations (D1 ≥500 floor, D3 16 L1–2 grammar rows) and the manifest-agreement scope; artifact §28.10 has the DB-requirement row._

## Business Rules

1. **The verifier is the truth; the manifest is the record.** Expectations stay in code; the manifest
   must agree with them.
2. **Never lower an expectation to make a reduction pass.** A failing count is the gate working.
3. **Additive assertions only.** This story adds five; it does not rewrite the 26.
4. **A count is asserted against its settled expectation, not a guess.** D1 and D3 were answered on
   2026-12-14, so coverage is checked against the ≥500 floor and the grammar literal is the measured 16
   L1–2 rows.
5. **D1 and D3 are settled** (owner, 2026-12-14): the two literals this story once had to defer now have
   their expectations, and the other three (100 flags, 200 ranks, 59 phonemes) are unchanged.
6. **Open implementation question for the architect — the two filtered counts have no manifest entry.**
   `content/seed/manifest.json` records only a per-file `{entries, sha256}` pair
   (`verify-pipeline.ts:971-1039`), so the 1,261-of-11,042 HSK 1–2 coverage figure and the 16-of-21 grammar
   subset have nothing in the manifest to agree with. Narrowing the agreement clause to the counts a
   per-file record can carry is this story's whole response (owner-directed, 2026-12-14): teaching the
   checksum generator to emit filtered counts is a change to that generator, which is outside this
   story's scope and left to the architect. The generator's separate defect — it writes `0` for every
   object-rooted phase-2 seed file, so the manifest cannot be trusted for those files until it is fixed —
   is recorded as a risk in the epic README and is likewise not fixed here. _(Recorded 2026-12-15: both
   questions remain **unowned architect questions**; no receiver assigned — see the Epic 28
   implementation README `### Carry-forward`.)_

## Related Issues

- **Epic 28: HSK 1–2 + Top 200 Dataset** _(link to [`README.md`](README.md))_ (Parent)
- **Story 28.2: Word→Character Coverage as an Assertion** _(link to [`story-28-2-word-character-coverage.md`](story-28-2-word-character-coverage.md))_ (Predecessor — produces the coverage figure)
- **Story 28.8: Pinyin Phoneme Layer** _(link to [`story-28-8-pinyin-phoneme-layer.md`](story-28-8-pinyin-phoneme-layer.md))_ (Predecessor — produces the 59)
- **Story 28.7: Grammar Tagged HSK 1–2** _(link to [`story-28-7-grammar-hsk-tagging.md`](story-28-7-grammar-hsk-tagging.md))_ (Predecessor — produces the grammar count)
- **Seed pipeline guide** _(link to [`docs/guides/data/seed-pipeline.md`](../../guides/data/seed-pipeline.md))_ (Reference — the manifest table this story updates)

## As-built outcome (2026-12-14)

Measured on branch `epic-28-hsk-dataset`:

- **Script refactored:** `apps/backend/scripts/verify/verify-seed-counts.ts` now exports
  `EXPECTED_TABLE_COUNTS` (26 entries, `PinyinPhoneme: 50 → 59`, 25 unchanged),
  `EXPECTED_DATASET_COUNTS` (phonemeTotal 59, phonemeInitials 21, phonemeFinals 38, handwritingSubset
  100, casualSpokenRank 200, hskCoverageFloor 500, grammarHsk1To2 16, grammarNullHskLevel 0) and the
  pure `evaluateSeedCounts(actual, manifest)` returning `{ ok, lines, failures }`; the CLI is
  `isMain`-guarded, accepts `--actual <path>` (snapshot mode) and sets
  `process.exitCode = result.ok ? 0 : 1`. No Prisma import at module load (lazy dynamic import in the
  CLI collector); coverage reuses `checkHskWordCharacterCoverage` from 28.2.
- **Packaged script:** `apps/backend/package.json` → `"db:verify:counts": "npx tsx scripts/verify/verify-seed-counts.ts"`; run `npm run db:verify:counts --workspace=@mandarin/backend`. No numbered gate row or solar command.
- **Five dataset lines (live DB):** all ✅ — `PinyinPhoneme total 59 / initials 21 / finals 38`,
  `Character isHskHandwritingSubset 100`, `Word casualSpokenRank non-null 200`,
  `HSK 1-2 word→character coverage 1244 covered (floor ≥500; unlinked 0, unresolved 0)` (detail:
  1,244 covered / 1,244 distinct / 1,261 junction rows), `GrammarPattern HSK 1-2 16`,
  `GrammarPattern hskLevel null 0`.
- **Manifest:** added `phase2["grammar-patterns.json"] = { entries: 21, sha256: "3531b7a0…6933" }`;
  the three file-representable counts agree (pinyin-phonemes 59, character-tags 100, word-tags 200) and
  grammar-patterns is 21. `npm run db:checksum` was re-run once: it zeroed the object-rooted entries
  (`character-tags.json`, `word-tags.json`, `quiz-formats.json`, `grammar-patterns.json`, plus new
  `chengyu.json`) and surfaced a stale `quiz-formats.json` sha; the manifest was restored, the
  `grammar-patterns.json` entry hand-applied and the stale `quiz-formats.json` sha corrected to
  `7a582760…86d8` (all sha256 values re-verified against files, 0 mismatches). The two filtered
  counts (HSK 1–2 coverage, 16-of-21 grammar subset) are excluded — architect question recorded in
  Business Rule 6, the script header and artifact §28.10.
- **Pre-existing failure (not fixed):** the live run exits 1 solely on `❌ User 12 (expected 2, diff 10)`
  — the Epic 27 carry-forward dev-DB mismatch; all 25 other tables, all five dataset lines and all four
  manifest lines are ✅.
- **Tests/gates:** `npx vitest run scripts/__tests__/verify-seed-counts.test.ts` → 11 passed;
  negative fixture run → exit 1 with `❌ Character isHskHandwritingSubset 99 (expected 100, diff -1)`;
  `db:verify:pipeline:phase3` → PASS 16/16; backend typecheck/lint, root format:check, doc links,
  system map, gate liveness, solar parity → see artifact §28.10.

## Implementation Status

- **Status**: completed
- **PR**: #70
- **Merge Date**: 2026-12-14
- **Key Commit**: `c2218511` — feat(story-28-10): add five dataset counts to seed-count gate
