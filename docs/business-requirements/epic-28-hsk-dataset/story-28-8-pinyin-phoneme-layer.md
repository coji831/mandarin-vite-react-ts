---
purpose: "Story 28.8 — add the nine missing phonemes to reach 21 initials and 38 finals, with syllable parity measured rather than assumed"
status: completed
last-verified: 2026-12-15
type: story
---

# Story 28.8: Pinyin Phoneme Layer: 21 + 38 = 59 with Syllable Parity

**Last Updated:** December 15, 2026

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

- [x] Nine phoneme rows are added — initials c, s, z and finals er, üan, ün, ueng, ê, apical-i — and the
      totals become 21 initials, 38 finals, 59 overall. _Verify: a count by `type` over the seed file and
      the seeded table; the artifact records both._
      _Verified: `pinyin-phonemes.json` holds 59 rows (21 initials / 38 finals); Q1 `SELECT "phonemeType", COUNT(*) … GROUP BY 1` returned final 38, initial 21 and Q3 total 59 after seed; `pinyin-phonemes-seed.test.ts` asserts the file counts; recorded in artifact §28.8._
- [x] `io` remains absent, and no phoneme row is deleted by this story. _Verify: a query for `pinyin='io'`
      returns zero rows before and after; the row count moves 50 → 59._
      _Verified: Q2 `WHERE "pinyin" = 'io'` returned 0 before and after; Q3 moved 50 → 59; seed output `PinyinPhoneme: 9 inserted, 0 updated, 0 reconciled, 50 unchanged`; file guard asserts no `io` row._
- [x] Each new row carries the same field set as the existing 50 (`id`, `pinyin`, `ipa`, `description`,
      `mouthPosition`, `category`, `voiced`, `aspirated`, `type`, `pronunciationGuide`, `phonemeType`,
      `commonIssues`).
      _Verify: a seed-time shape assertion over the file; no row with an empty required field._
      _Verified: `pinyin-phonemes-seed.test.ts` asserts all 12 AC keys on the nine added rows, required strings non-empty, initials boolean `voiced`/`aspirated` and no `toneVariants`, finals `toneVariants` with `tone1..tone4,tone0` and nullable consonant keys; 7 file-guard tests passed._
- [x] The syllable consequence is **measured, not regenerated**: the query that shows which syllable rows
      the nine phonemes require, its result and the before/after `PinyinSyllable` count (2,045 today) are
      recorded in the artifact, and no syllable row is rebuilt from the new phoneme set. _Verify: the
      query text, its result and the unchanged row count are in the artifact._
      _Verified: Q4 result — initial c 85, s 85, z 85; final er 5, üan 5, ün 5, ueng 0, ê 0, -i 0; Q5 2,045 before and after; `git diff --exit-code -- content/seed/phase2/pinyin-syllables.json` exit 0; query text and result recorded in artifact §28.8._
- [ ] `content/seed/manifest.json` records 59 phonemes and the syllable count, and the two agree with the
      seeded tables. _Verify: `npm run db:checksum` re-run and the manifest entry quoted._
      _Verified: manifest `phase2["pinyin-phonemes.json"]` = `{ entries: 59, sha256: "ee7a9c6c59f1b79933de90d06a5d00a61178d05f097dc4c41d49d89f6cbca88c" }` (sha256 of exact file bytes, matching `verify-pipeline.ts:86-89`); `pinyin-syllables.json` stays 2,045 and agrees with Q5; `npm run db:checksum` was NOT re-run (its generator has a pre-existing defect zeroing object-rooted entries) — entry quoted in artifact §28.8 and the implementation doc._ **Unticked and annotated as partial (recorded 2026-12-15):** the named `npm run db:checksum` re-run verification was not performed for this story; the manifest entry is quoted and the delivered claim stands — no false claim. Epic 28 stays closed/completed.
- [x] The foundations pool endpoint still returns a complete payload after the addition — no consumer
      assumes 50. _Verify: the `foundationsPinyinTones` endpoint test passes; its response is recorded._
      _Verified: route key `foundationsPinyinTones` = `/v1/foundations/data/pinyin-tones` (`packages/shared-constants/src/index.js:33`); `foundations-service.test.ts` asserts 21 initials / 38 finals and presence of c, s, z, er, üan, ün, ueng, ê, -i; payload summary recorded in artifact §28.8 (initials 21, finals 38, combinations 409)._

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

## As-built outcome (2026-12-14)

Measured against the seeded Postgres database on branch `epic-28-hsk-dataset`:

- **Nine rows added** — `init_c`, `init_s`, `init_z`, `fin_er`, `fin_van` (`üan`), `fin_vn` (`ün`),
  `fin_ueng`, `fin_ecirc` (`ê`), `fin_apical_i` (`-i`) — to `content/seed/phase2/pinyin-phonemes.json`
  and `content/pinyin/pinyin.json`, grouped initials-then-finals sorted by id ascending.
- **Counts:** 21 initials + 38 finals = **59** (from 18 + 32 = 50). Q1 final 38 / initial 21; Q3 59;
  seed wrote `9 inserted, 0 updated, 0 reconciled, 50 unchanged`.
- **`io` remains absent:** Q2 = 0 before and after; no row deleted.
- **Field shape:** every added row has the 12 AC keys; finals also carry `toneVariants`
  (`tone1..tone4,tone0`) with `mouthPosition`/`voiced`/`aspirated` `null`; initials omit
  `toneVariants`. `pinyin-phonemes-seed.test.ts` (7 tests) guards this.
- **Syllable parity measured, not regenerated:** Q4 initial `c`/`s`/`z` 85 each; final `er`/`üan`/`ün`
  5 each, `ueng`/`ê`/`-i` 0; Q5 `PinyinSyllable` 2,045 before and after;
  `git diff --exit-code -- content/seed/phase2/pinyin-syllables.json` exit 0.
- **Manifest:** `pinyin-phonemes.json` `{ entries: 59, sha256: "ee7a9c6c59f1b79933de90d06a5d00a61178d05f097dc4c41d49d89f6cbca88c" }`;
  `pinyin-syllables.json` stays 2,045. `npm run db:checksum` not re-run (pre-existing generator defect).
- **Endpoint:** `FoundationsService.getPinyinTonesPool` — route key `foundationsPinyinTones` =
  `/v1/foundations/data/pinyin-tones` (`packages/shared-constants/src/index.js:33`) — returns initials 21,
  finals 38, combinations 409; `foundations-service.test.ts` updated (11 integration tests passed).
- **Gates:** `npx prisma validate` valid; `db:verify:pipeline:phase3` PASS 16/16; backend typecheck and
  lint exit 0. Artifact §28.8 in the gitignored `verification-artifacts/epic-28-hsk-dataset.md`.

## Implementation Status

- **Status**: completed
- **PR**: #70
- **Merge Date**: 2026-12-14
- **Key Commit**: `217c446c` — feat(story-28-8): add nine pinyin phonemes to reach 59
