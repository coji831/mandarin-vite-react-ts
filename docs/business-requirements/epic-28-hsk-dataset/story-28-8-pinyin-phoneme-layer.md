---
purpose: "Story 28.8 — add the nine missing phonemes to reach 21 initials and 38 finals, with syllable parity measured rather than assumed"
status: planned
last-verified: 2026-12-14
type: story
---

# Story 28.8: Pinyin Phoneme Layer: 21 + 38 = 59 with Syllable Parity

**Last Updated:** December 14, 2026

## Description

**As a** foundations learner,
**I want** the pronunciation model to hold every phoneme the syllabus names,
**So that** tone and pinyin practice is not silently incomplete.

## Business Value

`PinyinPhoneme` (`apps/backend/prisma/schema.prisma:153-173`) holds **50 rows** — 18 initials and 32
finals (6 simple, 13 compound, 13 nasal) — seeded from `content/seed/phase2/pinyin-phonemes.json`. The
epic asks for **21 + 38 = 59** and for "dropping `io`".

Measured on 2026-12-14: **`io` never existed**, so there is nothing to drop, and **all nine additions are
absent** — the initials c, s, z and the finals er, üan, ün, ueng, ê and apical-i. The epic calls that
nine-item list "eight"; the arithmetic is unambiguous — 18 + 3 = 21 and 32 + 6 = 38 — so it is a pure
addition of nine rows, with no swap and no deletion.

The second half is where the risk lives. Only one consumer reads `PinyinPhoneme`:
`FoundationsService.getPinyinTonesPool` (`apps/backend/src/modules/foundations/services/FoundationsService.ts:55`),
served through `GET /v1/foundations/data/pinyin-tones` (route key `foundationsPinyinTones`) to the Pinyin
and Tones tabs. The quiz drills read `PinyinSyllable` instead (`AudioToPinyinAndToneStrategy`,
`ToneJudgmentStrategy`), and that table holds **2,045 rows**. Adding phonemes therefore does not, by
itself, put a new sound in front of a learner — which is why D5 asked whether the syllable set moves too.
**The owner settled it on 2026-12-14: the arc is a pure addition (50 → 59, nine rows) and
`PinyinSyllable` parity is measured by query — the 2,045 rows are not regenerated.** There is no
tone-gate code in the tree; that model is Epic 29's.

## Acceptance Criteria

- [ ] Nine phoneme rows are added — initials c, s, z and finals er, üan, ün, ueng, ê, apical-i — and the
      totals become 21 initials, 38 finals, 59 overall. _Verify: a count by `type` over the seed file and
      the seeded table; the artifact records both._
- [ ] `io` remains absent, and no phoneme row is deleted by this story. _Verify: a query for `pinyin='io'`
      returns zero rows before and after; the row count moves 50 → 59._
- [ ] Each new row carries the same field set as the existing 50 (`id`, `pinyin`, `ipa`, `description`,
      `mouthPosition`, `category`, `voiced`, `aspirated`, `type`, `pronunciationGuide`, `phonemeType`,
      `commonIssues`).
      _Verify: a seed-time shape assertion over the file; no row with an empty required field._
- [ ] The syllable consequence is **measured, not regenerated**: the query that shows which syllable rows
      the nine phonemes require, its result and the before/after `PinyinSyllable` count (2,045 today) are
      recorded in the artifact, and no syllable row is rebuilt from the new phoneme set. _Verify: the
      query text, its result and the unchanged row count are in the artifact._
- [ ] `content/seed/manifest.json` records 59 phonemes and the syllable count, and the two agree with the
      seeded tables. _Verify: `npm run db:checksum` re-run and the manifest entry quoted._
- [ ] The foundations pool endpoint still returns a complete payload after the addition — no consumer
      assumes 50. _Verify: the `foundationsPinyinTones` endpoint test passes; its response is recorded._

## Business Rules

1. **Pure addition.** No swap, no deletion, and no `io` row to remove.
2. **Nine rows, not eight.** The epic's own list is nine items; the totals it states require nine.
3. **Phonemes are not syllables.** Every claim about drills reaching new sounds must name
   `PinyinSyllable`.
4. **The manifest and the seed move together.** A count in one without the other is a failing gate.
5. **D5 is settled: a pure addition, with syllable parity measured** (owner, 2026-12-14). Nine rows are
   added; `io` has no row to remove; the syllable table is queried, not rebuilt.

## Related Issues

- **Epic 28: HSK 1–2 + Top 200 Dataset** _(link to [`README.md`](README.md))_ (Parent)
- **Story 28.10: The Seed-Count Gate** _(link to [`story-28-10-seed-count-gate.md`](story-28-10-seed-count-gate.md))_ (Consumer — asserts the 59)
- **Epic 29** (Consumer — the tone gate, whose model does not exist yet)
- **Epic 27-M1** (Retired predecessor — the layer was carried from there into this epic)

## Implementation Status

- **Status**: planned
- **PR**: TBD
- **Merge Date**: TBD
- **Key Commit**: TBD
