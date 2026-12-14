---
purpose: "Story 28.10 — make the seed-count verifier assert the five dataset counts, reachable from package.json, with a negative test and a manifest entry"
status: planned
last-verified: 2026-12-14
type: story
---

# Story 28.10: The Seed-Count Gate: Five Counts and a Negative Test

**Last Updated:** December 14, 2026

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
`verify-pipeline.ts:926-993` and refreshed by `npm run db:checksum` — but it **lacks
`grammar-patterns.json`**, so "seed manifest updated so `verify-seed-counts` fails when any of these
counts regresses" describes a chain with two missing links.

This story closes both: five literals with a fixture that proves they can fail, and a manifest that
agrees with them wherever a per-file `{entries, sha256}` record can carry the count.

## Acceptance Criteria

- [ ] `verify-seed-counts` is reachable from a packaged script, and the script's exit code is its
      verdict. _Verify: the exact script name and command are recorded in the artifact; a failing run
      exits non-zero._
- [ ] It asserts the five counts: 59 `PinyinPhoneme` rows (21 initials + 38 finals), 100
      `isHskHandwritingSubset` flags, 200 non-null `casualSpokenRank` values, the HSK 1–2 coverage
      figure from 28.2 measured against its ≥500 floor, and the 16 HSK 1–2 `GrammarPattern` rows
      (L1 8 + L2 8 of the 21). _Verify: each assertion is a named line in the script and appears in the
      artifact._
- [ ] A negative test reduces one count in a fixture and expects a non-zero exit; the fixture and the
      output are recorded. _Verify: the reduced count, the expected message and the exit code are in the
      artifact._
- [ ] `content/seed/manifest.json` gains a `grammar-patterns.json` entry, and the verifier's counts agree
      with the manifest's entries for the counts a per-file record can carry — the 59 phonemes
      (`pinyin-phonemes.json`), the 100 flags (`character-tags.json`) and the 200 ranks
      (`word-tags.json`); a disagreement fails rather than passing silently. The two filtered counts — the
      1,261-of-11,042 HSK 1–2 coverage figure from 28.2 and the 16-of-21 grammar subset — are **not**
      file-representable, because the manifest records only a per-file `{entries, sha256}` pair, so they
      are excluded from the agreement clause and recorded as an open implementation question in Business
      Rules. _Verify: `npm run db:checksum` is re-run, the diff is recorded, and the agreement check is
      named with its three file-representable counts and the two exclusions beside it._
- [ ] The 26 existing unfiltered table totals keep their current expectations; no unrelated total is
      re-baselined in this story, and a pre-existing failure is recorded as pre-existing rather than
      "fixed". _Verify: the before/after run of the script is quoted in the artifact._
- [ ] The gate's database requirement is stated: it queries Prisma, so it runs only with a seeded
      database, and the two counts that were waiting on D1 and D3 now carry their settled expectations
      (coverage against the ≥500 floor; 16 HSK 1–2 grammar rows). _Verify: one line in the script header
      and one row in the artifact._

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
   (`verify-pipeline.ts:929-993`), so the 1,261-of-11,042 HSK 1–2 coverage figure and the 16-of-21 grammar
   subset have nothing in the manifest to agree with. Narrowing the agreement clause to the counts a
   per-file record can carry is this story's whole response (owner-directed, 2026-12-14): teaching the
   checksum generator to emit filtered counts is a change to that generator, which is outside this
   story's scope and left to the architect. The generator's separate defect — it writes `0` for every
   object-rooted phase-2 seed file, so the manifest cannot be trusted for those files until it is fixed —
   is recorded as a risk in the epic README and is likewise not fixed here.

## Related Issues

- **Epic 28: HSK 1–2 + Top 200 Dataset** _(link to [`README.md`](README.md))_ (Parent)
- **Story 28.2: Word→Character Coverage as an Assertion** _(link to [`story-28-2-word-character-coverage.md`](story-28-2-word-character-coverage.md))_ (Predecessor — produces the coverage figure)
- **Story 28.8: Pinyin Phoneme Layer** _(link to [`story-28-8-pinyin-phoneme-layer.md`](story-28-8-pinyin-phoneme-layer.md))_ (Predecessor — produces the 59)
- **Story 28.7: Grammar Tagged HSK 1–2** _(link to [`story-28-7-grammar-hsk-tagging.md`](story-28-7-grammar-hsk-tagging.md))_ (Predecessor — produces the grammar count)
- **Seed pipeline guide** _(link to [`docs/guides/data/seed-pipeline.md`](../../guides/data/seed-pipeline.md))_ (Reference — the manifest table this story updates)

## Implementation Status

- **Status**: planned
- **PR**: TBD
- **Merge Date**: TBD
- **Key Commit**: TBD
