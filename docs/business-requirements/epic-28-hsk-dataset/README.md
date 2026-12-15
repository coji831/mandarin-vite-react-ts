---
purpose: "Epic 28 business requirements — re-tagging the existing HSK corpus to the pack's dataset definition, with every Phase-0 premise re-measured against the tree"
status: completed
last-verified: 2026-12-15
type: epic
---

# Epic 28: HSK 1–2 + Top 200 Dataset — Re-Tag the Corpus to the Pack's Definition

## Epic Summary

**Goal:** make the 82 MB corpus answer the pack's five dataset questions — the HSK 1–2 word and
character sets, the 100-character writing subset, the Top 200 glue words, the grammar set and the
59-phoneme pronunciation layer — by re-tagging, asserting and citing what the corpus already holds,
without adding new learning content.

**Key Points:**

- **The corpus already holds the data; this epic's deliverable is proof, not entry.** Measured on
  2026-12-14: 11,042 `WordHskLevel` junction rows (1,261 of them HSK L1–L2), 2,971 labelled characters
  (599 at L1–L2), exactly 100 writing-subset flags, 200 casual ranks, 50 phonemes (59 after 28.8) and 21 grammar
  patterns. Four of the epic's six headline numbers describe the syllabus or have no source in the
  tree; the other two (100 writing flags, 200 ranks) are already true.
- **500 and 371 are syllabus labels, not corpus states.** Both are the 2025 syllabus's cumulative L2
  values (`packages/shared-constants/src/hsk-word-counts.js:35-36`), while the tree holds 1,272 HSK
  1–2 word rows and 599 labelled L1–2 characters. Treating either label as a seed target would delete
  real tags — so both are settled as **coverage floors** (D1: ≥500 over 1,261 junction rows; D2: ≥371
  over 599 labelled characters), never as exact counts (owner, 2026-12-14).
- **Six premises fail measurement outright.** `audio_asset_uri` exists nowhere in schema, seed or
  code; `io` was never a phoneme, so AC6 has nothing to "drop"; `Character` carries no
  `@@index([frequencyRank])`; no word→character coverage assertion exists; `verify-seed-counts`
  asserts none of this epic's five counts and reads no manifest; and the "every drill and the tone
  gate read `PinyinPhoneme`" claim holds only for one endpoint, with no tone-gate code in the tree.
- **Every decision is now settled.** The owner answered D1–D6 on 2026-12-14, taking the recommended
  option in each case: floors for D1 and D2, the existing 21 tagged patterns for D3, a resolved audio
  reference with no new column for D4, 59 by nine-row addition for D5, and one index migration for D6.
  Each AC below states its resolved expectation; no story carries a "blocked on D#" rule.
- **The genuinely new schema surface is one index and nothing else:** no audio column (D4), one
  `@@index([frequencyRank])` on `Character` (D6), and no syllable regeneration (D5 — parity is
  measured by query). Everything else is assertion, query or citation.
- **Nothing is user-visible.** `UI: none` — no route, component, page or page-anatomy ledger entry
  changes. The `148` grammar figure and the `21–100` radical path are content authoring, which this
  epic's own boundary excludes; both are `deferred` with receivers named on 2026-12-14 (see the
  deferral table): the ~127 grammar patterns → Epic 35 — HSK 1–2 grammar authoring, the 80 radical
  records → EXP-01 — post-v1 content expansion.

**Status:** Completed — stories 28.1–28.10 implemented and committed; the seven epic-level acceptance criteria are ticked below with their measured verifiers (Phase 5 close, 2026-12-14).

**PR:** TBD · **Branch:** `epic-28-hsk-dataset`

**Last Update:** December 15, 2026

> **Scope authority — the binding text, A28's re-point, and what Phase-0 re-measurement changed.**
>
> The binding text is [epic-28.md](../../planning/epics/epic-28.md), which carries **MVP-02**. The
> [roadmap row](../../planning/epics-25-49.md) agrees with it — Sprint 1–2, role "Re-tag the existing
> corpus to the pack's dataset" — so the per-epic file wins over the roadmap row only in the trivial
> sense that it says more, never differently. MVP-02 is cited from `epic-28.md` alone; the roadmap row
> carries sprint and role, not the MVP tag.
>
> **No audit amendment overrides this epic.** The 2026 Product-Owner × Designer audit's **A28** was
> re-pointed to **Epic 35** by the 2026-12-12 dual-path rescope (`epics-25-49.md`: "A28 to 35", and
> §A28 now reads "Epic 35: two preconditions (moved from the retired Epic 28)"). Its subject —
> splitting the session picker out of `ReviewView`, and scoping interleaving to confusable-similar
> categories — belongs to the loop epic, not to a dataset epic. Epic 28 therefore carries **no
> amendment**, and its ratified body is simultaneously the binding text and the scope record.
>
> **Re-measured on 2026-12-14** (the `casualSpokenRank` and `grammarPatterns` line refs were refreshed
> 2026-12-15 after subsequent migrations shifted the schema lines; other line refs in the 2026-12-14
> measurement table are recorded as measured then) against the tree on branch `epic-28-hsk-dataset`, cut from `main` at
> `4cdde903` with Epic 27 merged. Each premise was read from the file named in its Evidence column; no
> number in the epic body is carried forward on trust. Re-running these reads is story 28.10's job, not
> the next reader's.

**Phase 0 measurement — every premise, as measured.**

| #   | Premise in the epic                                           | Measured on 2026-12-14                                                                                                                                                                                                                                                                                                    | Evidence                                                                               |
| --- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| A1  | 10,943 distinct / 11,092 rows, 57 short of 11,000             | Confirmed: 11,092 rows, 10,943 distinct; per level L1 500 · L2 772 · L3 973 · L4 1,000 · L5 1,071 · L6 1,140 · L7 5,636                                                                                                                                                                                                   | `content/seed/phase1/hsk-words.json`; `content/seed/phase2/words.json`                 |
| A2  | "500 HSK 1–2 words" is the target                             | **Contested.** 1,272 source rows (500 + 772) and 1,261 junction rows (497 + 764) already carry L1–L2 tags. 500 is the HSK-2025 cumulative L2 value (`hsk-word-counts.js:35`); the 2021-draft series (`:40`) also totals 1,272                                                                                             | `content/seed/phase2/word-hsk-levels.json`                                             |
| A3  | 50 duplicates collapse under `(wordId, hskLevel)`; 11,042     | Confirmed: 11,092 − 50 = 11,042; 11,042 − 10,943 = 99 genuine multi-level tags                                                                                                                                                                                                                                            | phase-1 and phase-2 word files; `schema.prisma:513-524` (`@@id` at `:522`)             |
| A4  | 2,971 labelled characters, 117 short of 3,088                 | Confirmed: 2,971 labels over a 103,006-row character corpus; per level 300/299/300/301/300/300/1,171; ceiling 3,088 at `hsk-word-counts.js:36`                                                                                                                                                                            | `content/seed/phase2/characters.json`; `content/seed/phase2/character-hsk-levels.json` |
| A5  | 371 recognition characters for HSK 1–2                        | **Contested.** 371 is the syllabus cumulative L2 target; the tree holds **599 labelled L1–2** (300 + 299). Recognition exists only as `hskLevel` / `CharacterHskLevel` — there is no recognition flag                                                                                                                     | `hsk-word-counts.js:36`; `schema.prisma:227-271`, model at `:527`                      |
| A6  | Exactly 100 carry the writing-subset flag                     | Confirmed: `Character.isHskHandwritingSubset` (`schema.prisma:242`, index `:270`); 100 ids in `character-tags.json`, whose `derivedFrom` line already labels them **derived**; guard test `study-tags-seed.test.ts:59-67`. The open work is AC2's citation, not the flag                                                  | as listed                                                                              |
| A7  | `WordCharacter` cross-link; assert coverage                   | Junction at `schema.prisma:538-549`, 21,715 seed rows. **No coverage assertion exists** — checks are FK existence, pair uniqueness and sequence order only (`verify-pipeline.ts:390-421`, `:674-746`); unresolved glyphs are a warning (`build-word-entries.ts:272,377`)                                                  | as listed                                                                              |
| A8  | Top 200 carry `casualSpokenRank` + audio metadata             | **Half false.** `casualSpokenRank` populated for exactly 200 rows (`schema.prisma:492`, index `:508`; `word-tags.json`; writer `sync-helpers.ts:1438-1521`, casual-rank block `:1503-1511`). **`audioAssetUri` does not exist** in schema, seed or code — its only occurrence is the epic text                            | repo-wide search                                                                       |
| A9  | Grammar 70 → 148 structures, HSK-tagged                       | **Contested.** 21 rows today (L1 8 · L2 8 · L3 2 · L4 3), all HSK-tagged (`schema.prisma:935-957`). `70` has **no source in the tree**; `148` appears only in epic text (here and `epic-35.md:36`,`:62`). Reaching 148 means authoring ~127 patterns                                                                      | `content/seed/phase2/grammar-patterns.json`                                            |
| A10 | 18+32 = 50 → 21+38 = 59, dropping `io`                        | **Partly false.** 50 confirmed: 18 initials, 32 finals (6 simple + 13 compound + 13 nasal). `io` **never existed**; all nine additions (c, s, z; er, üan, ün, ueng, ê, apical-i) are absent. It is 50 → 59 pure addition — nine rows, though the epic calls them eight                                                    | `content/seed/phase2/pinyin-phonemes.json`; `schema.prisma:153-173`                    |
| A11 | Drills + tone gate read `PinyinPhoneme`                       | **False as stated.** Only `FoundationsService.getPinyinTonesPool` (`:55`) reads it → `GET /v1/foundations/data/pinyin-tones` (route key `foundationsPinyinTones`) → Pinyin/Tones tabs. Quiz drills read `PinyinSyllable` (`AudioToPinyinAndToneStrategy`, `ToneJudgmentStrategy`). **No tone-gate code exists** (Epic 29) | as listed                                                                              |
| A12 | `Character` carries `@@index([frequencyRank])`                | **False.** Absent (`schema.prisma:264-271`); the index exists only on `Word` (`:507`). `Character.frequencyRank` exists (`:235`) but is derived from per-character word counts (`build-word-character-junction.ts:186-191`)                                                                                               | `schema.prisma`                                                                        |
| A13 | Radicals 20 → 50 → 100 "content-validated"; Core-300 by query | 20 radicals today; "content-validated" keys off one rule (no `hskCharacters` key) in `scripts/validate-radical-content.ts:11-23`; **no Core-300 query exists**                                                                                                                                                            | `content/radicals/index.json`; `content/seed/phase2/radicals.json`                     |
| A14 | `verify-seed-counts` fails when these counts regress          | Script `apps/backend/scripts/verify/verify-seed-counts.ts`, **no npm script** (invoked as `npx tsx scripts/verify/verify-seed-counts.ts`); asserts 26 unfiltered table totals (`:14-41`). **None of this epic's five counts** is asserted                                                                                 | as listed                                                                              |
| A15 | A seed manifest exists that the gate reads                    | It reads **no manifest** — it queries Prisma against in-memory literals. `content/seed/manifest.json` exists (`verify-pipeline.ts:971-1039`, `npm run db:checksum`) and **lacks `grammar-patterns.json`**                                                                                                                 | as listed                                                                              |

**Premises that no longer hold** — the list the stories are written against:

1. **`audio_asset_uri` does not exist** (A8). No AC names that column and no story asserts its presence;
   D4 settled the audio requirement as a **resolved reference** through the existing TTS capability,
   asserted in the verification artifact.
2. **`io` was never a phoneme** (A10). AC6's "dropping `io`" is corrected to a pure addition
   (50 → 59), and `PinyinPhoneme` has no row to delete.
3. **"70 → 148 grammar structures"** (A9): `70` has no source anywhere in the tree, and `148` is 127
   patterns of new authoring — against the epic's own "adds no new learning content". D3 **withdrew the
   148 from this epic**; the grammar story tags and proves queryability of the existing 21 rows, and the
   148 is `deferred` to Epic 35 — HSK 1–2 grammar authoring (recorded 2026-12-14).
4. **"500 HSK 1–2 words" as a corpus state** (A2): 1,272 rows are already tagged. D1 settled it as a
   **coverage floor of ≥500**, asserted over the 1,261 existing junction rows — no pruning, no re-tagging.
5. **"371 recognition characters" as a corpus state** (A5): 599 labels already exist. D2 settled it as a
   **coverage floor of ≥371**, asserted over the 599 labelled L1–2 characters, with no new column —
   recognition stays `CharacterHskLevel` / `Character.hskLevel`.
6. **`Character` carries `@@index([frequencyRank])`** (A12): it does not. D6 put the index **in scope as
   the epic's one migration**; Core-300 stays a query in the verification artifact, never a table.
7. **"every pronunciation drill and the tone gate's own model read `PinyinPhoneme`"** (A11): one
   endpoint reads it; drills read `PinyinSyllable`; the tone gate belongs to Epic 29.
8. **"`verify-seed-counts` fails when any of these counts regresses"** (A14/A15): it fails on none of
   them, has no packaged entry point, and reads no manifest.
9. **"Cross-link … and assert coverage rather than assuming it"** (A7): the junction is populated, but
   the assertion the epic asks for does not exist — that is the work, not the verification.
10. **"20 → 50 → 100 content-validated radicals"** (A13): "content-validated" is one rule, and there
    is no Core-300 query to derive the third set.
11. **"Exactly 100 characters carry the writing-subset flag"** (A6) is the one premise that is already
    true; AC2's remaining clause is the cited source, and the data file already records the set as
    derived with a receiver (epic 36).

## Background

**Why a dataset epic exists at all.** The corpus is large — 82 MB across words, characters, radicals,
strokes, pinyin, grammar and chengyu — but size is not the pack's question. MVP-02 asks five concrete
questions: which words are HSK 1–2, which characters a learner recognises at that level, which 100
characters they write, which 200 spoken glue words carry the loops, and which 59 phonemes the
pronunciation model can address. Today every one of those answers is either a syllabus number quoted
as if it were a corpus state, or a fact nobody asserts.

**Why "assert" is the deliverable and not a footnote.** The seed pipeline is hash-gated and
idempotent, and it verifies foreign keys, pair uniqueness and sequence order — but not coverage. A
word can lose all of its constituent characters and the pipeline stays green; an unresolved glyph is a
build-time warning (`build-word-entries.ts:272,377`) that no gate reads. A dataset epic whose whole
claim is "the corpus answers these questions" cannot rest on warnings. AC1, AC3, AC6 and AC7 are
therefore written as assertions with named verifiers, and AC5 is the gate that makes a regression fail
the build instead of surfacing in a learner's session.

**Why the five counts are in one epic.** They share one denominator. The HSK 1–2 word set (28.1)
bounds the coverage count (28.2), the character scope (28.3) bounds the writing subset's parent set
(28.4), the rank set (28.5) overlaps the word set, and the seed-count gate (28.10) asserts all four
plus the phoneme total. Splitting them would let four different definitions of "HSK 1–2" coexist —
which is how `hsk-word-counts.js` came to hold two incompatible series (`:35` and `:40`) while labels
printed from it went unchallenged.

**Why the phoneme layer landed here.** It was carried from the retired Epic 27-M1 because it is a data
layer, not a surface: `PinyinPhoneme` feeds the foundations pool, and the pool feeds the Pinyin and
Tones tabs. Nothing in it is UI. The correction the measurement forces is that it is a pure addition —
no swap, no deletion — and that the drills read a _different_ table (`PinyinSyllable`, 2,045 rows), so
"adding phonemes" and "the drills see the new sounds" are two claims, not one.

**Why the radical path is a path and not a build.** The research keeps radicals as authoring material
rather than a learning track, so the epic's radical boundary is a validated-set definition plus a
derivation query, not 80 new radical records. Authoring those is post-v1 content work: the 80 records
(radicals 21–100) are carried to EXP-01 — post-v1 content expansion (recorded 2026-12-14); 28.9 records
the rule and the query, and the counts stay where they are.

**Why nothing here is a UI change.** `UI: none`. `.github/page-inventory.json` must be unchanged at
close, and the design gate records "no surfaces" rather than a preview.

## User Stories

This epic consists of the following user stories:

1. **HSK 1–2 Word Scope and the Coverage Floor** _(link to [`story-28-1-hsk-1-2-word-scope.md`](story-28-1-hsk-1-2-word-scope.md))_
   - As the data owner, I want the HSK 1–2 word set defined by a query over the tags that already
     exist, so that every later count has one denominator and "500" is never mistaken for a corpus
     state.

2. **Word→Character Coverage as an Assertion** _(link to [`story-28-2-word-character-coverage.md`](story-28-2-word-character-coverage.md))_
   - As the product, I want every HSK 1–2 word proven to resolve to constituent characters, so that a
     word with no characters is a failing check rather than a warning nobody reads.

3. **Recognition-Character Scope: 371 or 599** _(link to [`story-28-3-recognition-character-scope.md`](story-28-3-recognition-character-scope.md))_
   - As the data owner, I want the recognition set defined from the labels the tree actually carries,
     so that "371 recognition characters" is never documented as a corpus state it never was.

4. **The 100-Character Writing Subset and Its Cited Source** _(link to [`story-28-4-writing-subset-source.md`](story-28-4-writing-subset-source.md))_
   - As the compliance owner, I want the 100 writing-subset characters recorded with the source they
     came from, so that the flag is defensible and not merely internally consistent.

5. **Top 200 Casual Rank Without Gap or Duplicate** _(link to [`story-28-5-top-200-casual-rank.md`](story-28-5-top-200-casual-rank.md))_
   - As the loop epics, I want the 200 ranks dense and unique in the seeded table, so that "the top N"
     is addressable without consulting a data file.

6. **Audio Metadata for the Top 200** _(link to [`story-28-6-top-200-audio-metadata.md`](story-28-6-top-200-audio-metadata.md))_
   - As the owner deciding how spoken audio is addressed, I want each of the Top 200 to resolve to an
     audio reference through the existing TTS capability, with that resolution asserted rather than
     assumed, so that no acceptance criterion asserts a field that does not exist.

7. **Grammar Tagged HSK 1–2 and Queryable by Level** _(link to [`story-28-7-grammar-hsk-tagging.md`](story-28-7-grammar-hsk-tagging.md))_
   - As an HSK 1–2 learner, I want the grammar patterns that exist to be filterable by level, so that a
     practice surface can present them in order without inventing the set.

8. **Pinyin Phoneme Layer: 21 + 38 = 59 with Syllable Parity** _(link to [`story-28-8-pinyin-phoneme-layer.md`](story-28-8-pinyin-phoneme-layer.md))_
   - As a foundations learner, I want the pronunciation model to hold every phoneme the syllabus names,
     so that tone and pinyin practice is not silently incomplete.

9. **Character Frequency Index, Core-300 Query, Radical Path** _(link to [`story-28-9-character-index-core-300-radicals.md`](story-28-9-character-index-core-300-radicals.md))_
   - As the loop epics, I want characters addressable by frequency and the Core-300 derivable by query,
     so that frequency-ordered character sets are a query rather than a new table.

10. **The Seed-Count Gate: Five Counts and a Negative Test** _(link to [`story-28-10-seed-count-gate.md`](story-28-10-seed-count-gate.md))_
    - As the owner of the data gate, I want one verifier that fails when any dataset count regresses,
      proven by a deliberate reduction, so that the dataset cannot silently shrink between seeds.

## Story Breakdown Logic

This epic is divided into stories based on the following approach:

- **28.1 goes first and alone.** It fixes the HSK 1–2 denominator that 28.2, 28.3 and 28.10 all count
  against, and it carries D1's settled floor (≥500 asserted over the 1,261 junction rows). Every later
  story that says "every HSK 1–2 word" is meaningless until this one says which words those are.
- **28.2 depends on 28.1** because a coverage assertion needs a defined set; it is also the story that
  turns a build-time warning into a gate, which is the epic's central claim.
- **28.3 and 28.4 are adjacent but distinct.** 28.3 defines the recognition set (D2: ≥371 over the 599
  labelled characters); 28.4 owns the writing subset, whose only open item is a citation. They share one
  syllabus table and must be read together, but merging them would hide that 28.4 is a documentation
  deliverable and 28.3 is a scope record.
- **28.5 before 28.6.** The ranks are decided data (a `frequencyRank` ordering already asserted at the
  source-file level); the audio reference is a resolved one (D4 — the existing TTS capability, asserted
  not stored). Keeping them separate means the rank invariants do not wait on the audio assertion.
- **28.7 is independent of all word work** and D3 has re-bounded it to the existing 21 rows. It exists as
  its own story so "tag 21 rows and prove queryability" and "author 127 patterns" stay visibly different
  outcomes; the second is `deferred` to Epic 35 — HSK 1–2 grammar authoring (recorded 2026-12-14).
- **28.8 is independent of the word stories** but shares the manifest with 28.10, so its counts land
  before the gate reads them.
- **28.9 is the only story with a schema migration** (D4 forbids an audio column), and it is independent
  of the rest.
- **28.10 closes**, because it asserts the outputs of all nine others. Writing it first would mean
  re-writing its literals after every other story landed.

Each story is independently committable on `epic-28-hsk-dataset`; together they satisfy the seven epic
ACs plus the phoneme, radical and overlap boundary items.

**Story table.**

| Story | Scope                                                                                                                     | AC                     | Depends on | Status    | Close criterion                                                                                   |
| ----- | ------------------------------------------------------------------------------------------------------------------------- | ---------------------- | ---------- | --------- | ------------------------------------------------------------------------------------------------- |
| 28-1  | HSK 1–2 set by query over `WordHskLevel`; ≥500 floor over the 1,261 junction rows; overlap shared                         | AC1 (denominator)      | —          | completed | the set and its size are recorded; junction totals unchanged; no tag pruned                       |
| 28-2  | Coverage check in the verify path: words without characters, words with unresolved glyphs, both counted                   | AC1                    | 28-1       | completed | the check reports on today's data, fires on a fixture, coverage asserted ≥500                     |
| 28-3  | Recognition set from `CharacterHskLevel`; ≥371 floor over the 599 labelled; no label removed                              | AC2 (parent set)       | —          | completed | per-level counts before and after are identical; the definition is written down                   |
| 28-4  | The 100 flags stay 100 and L1–L2; the artifact cites the source or records it derived with its receiver                   | AC2                    | 28-3       | completed | artifact carries the source line; guard test unchanged and green                                  |
| 28-5  | Top 200 ranks: 200 rows, 1–200, no gap, no duplicate, asserted on the seeded table                                        | AC3 (rank)             | 28-1       | completed | a query proves density and uniqueness against the seeded table                                    |
| 28-6  | Audio reference resolved through the existing TTS capability (`ttsAudio`); no column; resolution asserted in the artifact | AC3 (audio)            | 28-5       | completed | 200 resolutions asserted; the schema diff is empty                                                |
| 28-7  | Every `GrammarPattern` carries `hskLevel`; L1–2 queryable via `grammarPatterns`; 21 rows, no authoring                    | AC4                    | —          | completed | unfiltered listing unchanged; L1 filter returns 8; the 148 recorded as deferred                   |
| 28-8  | Nine phoneme rows added (21 initials + 38 finals = 59); `io` untouched; `PinyinSyllable` parity measured by query         | AC6                    | —          | completed | seed holds 59; the pool endpoint still serves a complete payload                                  |
| 28-9  | `Character` frequency index by migration; Core-300 by query in the artifact; radical rule stated; no new radical records  | AC7 + radical boundary | —          | completed | one index in the migration diff; the query and its plan are in the artifact                       |
| 28-10 | Five counts in `verify-seed-counts`, a packaged entry point, the negative test, the manifest entry                        | AC5                    | 28-1…28-9  | completed | deliberate reduction fails the gate; manifest and verifier agree on the file-representable counts |

## Acceptance Criteria

- [x] **AC1 — Every HSK 1–2 word resolves to its constituent characters, asserted as coverage over a
      floor of ≥500.** For the set fixed by 28.1 (1,261 junction rows today: 497 L1 + 764 L2), each word
      either resolves through `WordCharacter` to at least one character or appears on the artifact's
      unresolved list with its count; coverage is reported as a measured number and asserted against the
      floor of 500 — never as an exact count — and the junction total (21,715 seed rows) is reported.
      _Verify: a coverage check in the verify path, beside the existing FK/pair/sequence checks
      (`verify-pipeline.ts:390-421`, `:674-746`), emits both counts and its verdict against the floor; a
      fixture word with no junction row makes the check report it; the artifact records the run._
      _Verified: `verify-pipeline.ts` Phase 3 reports `P3: HSK 1-2 word→character coverage` — PASS 16/16,
      exit 0 — over 1,261 junction rows / 1,244 distinct HSK 1–2 words: **1,244 covered, 0 unlinked, 0
      unresolved**, asserted against the ≥500 word floor over 21,715 `WordCharacter` rows; the unit
      fixture (7 tests) returns `ok=false` for an unlinked and for an unresolved word; artifact §28.2,
      story 28-2 implementation record._
- [x] **AC2 — Exactly 100 L1–L2 characters carry the writing-subset flag, drawn from a recognition set
      of ≥371 asserted over the 599 labelled characters, and the artifact cites where the list came
      from.** The count and the level membership are already true and guarded
      (`study-tags-seed.test.ts:59-67`); what this AC adds is the citation — the syllabus table, or the
      word "derived" with the derivation rule and its receiving epic (36). Recognition is
      `CharacterHskLevel` / `Character.hskLevel`; no recognition column is added. _Verify: the
      artifact's source line; the coverage figure reported against the ≥371 floor; the guard test still
      passes unchanged; no character added to or removed from the list unless a transcribed source
      exists._
      _Verified: **100 flags** (100 distinct, 100 at L1–L2 — L1 72 + L2 28) over **599** labelled L1–2
      characters (300 + 299 of 2,971 `CharacterHskLevel` labels), asserted as a floor of ≥371; the source
      line is quoted verbatim from `character-tags.json` `derivedFrom` ("DERIVED, not official … Relabel
      it from the syllabus list when that list is transcribed (epic 36)"); guard test
      `study-tags-seed.test.ts` 4 tests passed, unchanged; no data-file diff; artifact §28.3–28.4, story
      28-4 implementation record._
- [x] **AC3 — The Top 200 ranks are dense and unique, and each of the 200 resolves an audio reference
      through the existing TTS capability.** 200 rows, minimum 1, maximum 200, 200 distinct ranks, no
      null (`Word.casualSpokenRank`, `schema.prisma:492`). The audio half is a resolved reference, not a
      stored one: each ranked word resolves through the unified TTS capability (route key `ttsAudio`,
      `packages/shared-constants/src/index.js:9` → `/v1/tts`), and that resolution is **asserted in the
      verification artifact**, never assumed. No `audioAssetUri` / `audio_asset_uri` column exists today
      and none is added. _Verify: a query over the seeded table for the four rank invariants; the
      artifact's resolution record for all 200 words, naming its assertion mechanism; the derivation
      (`frequencyRank` ordering, not measured speech) restated wherever the count is printed._
      _Verified: seeded-table query — 200 non-null ranks, min 1, max 200, 200 distinct (of 10,943 `Word`
      rows), all 200 ranked words HSK 1–2; mutation fixtures (null rank, duplicate rank) inside
      `BEGIN … ROLLBACK` each fired the check; **200/200** words resolved through
      `AudioService.getTtsUrl` → `tts/{hash}.mp3` for `POST /v1/tts` (route-level resolved-reference
      assertion, default voice `cmn-CN-Wavenet-B`), 0 failures; the derivation line is quoted from
      `word-tags.json` `derivedFrom`; no `audioAssetUri` column; artifact §28.5–28.6, story 28-6
      implementation record._
- [x] **AC4 — All 21 `GrammarPattern` rows carry an HSK level and are queryable by level; the 148 figure
      is withdrawn.** All 21 rows carry `hskLevel` (L1 8 · L2 8 · L3 2 · L4 3 today), and the L1–2 subset
      is reachable through `GET /v1/grammar/patterns` with the additive `hskLevel` filter (route key
      `grammarPatterns`, `packages/shared-constants/src/index.js:64`). No grammar pattern is authored by
      this epic. _Verify: a seed-time assertion that no row has a null level; the filtered request
      returns only the requested level; the unfiltered listing is byte-identical to today's; the
      artifact records 21 and the withdrawal of the 148._
      _Verified: 21 rows — L1 8 · L2 8 · L3 2 · L4 3 — **0 null `hskLevel`** (the seed-time aggregate
      throws when the null count is > 0), L1–2 = **16**; the unfiltered listing is identical before and
      after (`UNFILTERED_IDENTICAL = True`); `hskLevel=1` → 8 items and `hskLevel=2` → 8 items
      (grammar-api + grammar-seed 25 tests, controller unit test 6 tests, all passed); no pattern
      authored; the 148 withdrawn, deferred to Epic 35; artifact §28.7, story 28-7 implementation
      record._
- [x] **AC5 — The seed-count gate fails when any of the five counts regresses, proven by a deliberate
      reduction.** `verify-seed-counts` is reachable from `package.json`, asserts the 59 phonemes, the
      100 writing flags, the 200 ranks, HSK 1–2 coverage and the grammar L1–2 rows, and a fixture that
      reduces one of them produces a non-zero exit. The manifest and the verifier agree on the counts a
      per-file record can carry — the 59 phonemes (`pinyin-phonemes.json`), the 100 flags
      (`character-tags.json`) and the 200 ranks (`word-tags.json`); the two filtered counts (the
      1,261-of-11,042 coverage figure and the 16-of-21 grammar subset) are **not** file-representable and
      are recorded in 28.10 as an open implementation question for the architect.
      _Verify: the script's own run plus the negative test's recorded output; the agreement check named
      against its three file-representable counts with the two exclusions listed beside it; today the
      script asserts 26 unfiltered table totals, none of them these five (A14), and reads no manifest
      while `content/seed/manifest.json` lacks `grammar-patterns.json` (A15)._
      _Verified: `npm run db:verify:counts --workspace=@mandarin/backend` (new packaged script) asserts
      59 phonemes = 21 initials + 38 finals, 100 writing flags, 200 ranks, HSK 1–2 coverage (1,244
      covered, floor ≥500, 0 unlinked, 0 unresolved) and 16 grammar L1–2 rows / 0 null levels, and agrees
      with `content/seed/manifest.json` on `pinyin-phonemes.json` 59, `character-tags.json` 100,
      `word-tags.json` 200 and `grammar-patterns.json` 21; the negative fixture
      (`scripts/__tests__/fixtures/verify-seed-counts.reduced.json`, handwritingSubset 99) exits 1 with
      `❌ Character isHskHandwritingSubset 99 (expected 100, diff -1)`; unit tests 11 passed; the live run
      exits 1 on the pre-existing `❌ User 12 (expected 2, diff 10)` only — 25/26 table totals ✅; the two
      filtered counts are excluded as the recorded architect question; artifact §28.10, story 28-10
      implementation record._
- [x] **AC6 — `PinyinPhoneme` holds 21 initials and 38 finals (59 total), reached by adding nine rows;
      `io` is absent because it never existed.** The epic's "dropping `io`" is corrected: 18 + 32 = 50 →
      21 + 38 = 59 is a pure addition of nine rows (c, s, z; er, üan, ün, ueng, ê, apical-i). Nothing is
      deleted and nothing is swapped. `PinyinSyllable` parity (2,045 rows today) is **measured by query**
      in the verification artifact — the table is not regenerated. _Verify: a seed-count assertion on 59
      and on both type totals (21 initials + 38 finals); a presence check per added phoneme; a query
      confirming no `io` row exists (none does today); the syllable parity query and its result; seed and
      manifest agree on 59._
      _Verified: `PinyinPhoneme` **59 = 21 initials + 38 finals** (was 50 = 18 + 32), the nine rows
      `init_c`, `init_s`, `init_z`, `fin_er`, `fin_van`, `fin_vn`, `fin_ueng`, `fin_ecirc`,
      `fin_apical_i`; `WHERE pinyin = 'io'` → **0** before and after; `PinyinSyllable` **2,045 rows**
      unchanged (empty diff, measured not regenerated — parity for the nine: c/s/z 85 each; er/üan/ün 5
      each; -i/ueng/ê 0); manifest `pinyin-phonemes.json` entries 59, sha `ee7a9c6c…`; seed output "9
      inserted, 0 updated, 50 unchanged"; `pinyin-phonemes-seed.test.ts` 7 tests +
      `foundations-service.test.ts` (21 initials / 38 finals in the pool payload) passed; artifact §28.8,
      story 28-8 implementation record._
- [x] **AC7 — `Character` carries `@@index([frequencyRank])` by migration, and the Core-300 set is a
      query recorded in the verification artifact rather than a table.** _Verify: the migration diff
      names exactly one index and no column change; the artifact holds the query text, its 300 rows and
      the planner's verdict; `Character.frequencyRank` keeps its derivation stated as per-character word
      counts (`build-word-character-junction.ts:186-191`); no new model appears in `schema.prisma`._
      _Verified: hand-written migration `20261214120000_add_character_frequency_rank_index` holds exactly
      `CREATE INDEX "Character_frequencyRank_idx" ON "Character"("frequencyRank")` (with the reversal
      comment; no column, constraint or model), applied in 3,969 ms; `pg_indexes` confirms the btree
      index; the Core-300 query returned **300** non-null ascending rows (ranks 1..300, `不` rank 1 …
      `效` rank 300) and `EXPLAIN (ANALYZE, BUFFERS)` chose `Index Scan using
"Character_frequencyRank_idx"`; the `frequencyRank` derivation restated as per-character word
      counts; `character-frequency-index.test.ts` 2 tests passed; no new model in `schema.prisma`;
      artifact §28.9, story 28-9 implementation record._

> D1–D6 were settled by the owner on 2026-12-14, and every AC above states its resolved expectation.
> None of these boxes was ticked at Phase 1 — a settled decision does not start a story — and none was
> ticked before its code was verified; all seven were ticked at the Phase 5 close (2026-12-14), each
> with its measured `_Verified` clause.

## Architecture Decisions

### Decisions settled by the owner (D1–D6, 2026-12-14)

The owner answered all six on 2026-12-14, taking the option recommended at Phase 0 in every case. Each
entry keeps the conflict and the measured facts, then records the decision, its one-line reason and the
stories it unblocks. No story re-opens a decision — a story that departs from one is a scope change
nobody approved — and the deferrals the decisions create are listed in the receiver table under
Implementation notes.

**D1 — The HSK 1–2 word requirement is a coverage floor of ≥500 words, asserted over the existing
junction rows.**

- **Conflict:** the epic's goal names "500 HSK 1-2 words"; the corpus holds 1,272 source rows
  (500 L1 plus 772 L2) and 1,261 junction rows (497 + 764) already tagged L1–L2.
- **Measured:** 500 is the 2025 syllabus's **cumulative** L2 value (`hsk-word-counts.js:35`), and the
  2021-draft series in the same file (`:40`) totals the same 1,272 — a coincidence of series, not
  evidence about the corpus.
- **Decided 2026-12-14 (owner):** **coverage floor.** The HSK 1–2 word requirement is a floor of
  **≥500 words**, asserted over the **1,261 existing L1–L2 `WordHskLevel` junction rows** (497 L1 + 764
  L2). No pruning and no re-tagging of the 1,272 source rows. AC and story wording asserts coverage,
  never an exact count.
- **Why:** pruning would delete real L2 tags to satisfy a syllabus label, and the epic's own boundary
  forbids inventing content to reach a number — so it forbids deleting it too.
- **Unblocks:** 28.1, 28.2, 28.10.

**D2 — The recognition-character requirement is a coverage floor of ≥371, asserted over the 599
labelled characters.**

- **Conflict:** the epic names "371 recognition characters"; the tree labels 599 characters L1–L2
  (300 + 299).
- **Measured:** 371 is the syllabus's cumulative L2 **recognition** target (`hsk-word-counts.js:36`).
  Recognition has no flag of its own — it exists only as `hskLevel` / `CharacterHskLevel`
  (`schema.prisma:227-271`, model at `:527`), so "a recognition character" is a query result, not a
  stored property.
- **Decided 2026-12-14 (owner):** **coverage floor, no new column.** The recognition-character
  requirement is a floor of **≥371**, asserted over the **599** labelled L1–L2 characters (300 + 299).
  No recognition column is added; recognition stays `CharacterHskLevel` / `Character.hskLevel`.
- **Why:** 371 and 599 measure different things (a syllabus cumulative target vs. the corpus's level
  labels), and a new flag with no consumer re-creates the extra-layer problem Epic 27 spent a story
  removing.
- **Unblocks:** 28.3, 28.4 (parent set), 28.10.

**D3 — Grammar is re-bounded to tagging and proving queryability of the existing 21 rows; the 148
figure is withdrawn and deferred.**

- **Conflict:** the epic's boundary says "70 → 148 structures" over the existing `GrammarPattern` rows
  while the same epic says it "adds no new learning content". Those cannot both hold: the tree holds 21
  rows (L1 8 · L2 8 · L3 2 · L4 3), so 148 means authoring ~127 new patterns.
- **Measured:** `70` has **no source anywhere in the tree**; `148` appears only in epic text — here and
  in `epic-35.md`'s boundary bullet and AC4, where it is also an AC (corrected there by a dated measured-
  premise block, 2026-12-14). The one grammar-authoring line in the plan at decision time was **EXP-01**
  (post-v1 HSK 3–4 expansion, "339 grammar"), a different level band; the owner assigned the HSK 1–2
  authoring to Epic 35 (recorded 2026-12-14).
- **Decided 2026-12-14 (owner):** **re-bounded, no content authoring.** The grammar story is "tag and
  verify the existing **21** `GrammarPattern` rows and prove they are queryable by HSK level through
  `GET /v1/grammar/patterns`". The **148 figure is withdrawn** from this epic, and no grammar pattern is
  authored here. The 148 is recorded as `deferred` with its receiver named — **Epic 35 — HSK 1–2
  grammar authoring (recorded 2026-12-14)** (see the deferral table).
- **Why:** ~127 authored patterns are a content programme, not a dataset story, and no epic in 25–49
  owned HSK 1–2 grammar authoring when D3 was decided (EXP-01 owns the HSK 3–4 band); the owner assigned
  that authoring to Epic 35 on 2026-12-14.
- **Unblocks:** 28.7 and AC4; Epic 35's AC4 premise is corrected in `epic-35.md` (2026-12-14).

**D4 — The Top 200's audio reference is a resolved reference through the existing TTS capability; no
column is added.**

- **Conflict:** the epic requires "native-speed and learner-speed audio metadata (`audio_asset_uri`
  presence asserted, not assumed)". `audioAssetUri` appears **nowhere** in schema, seed or code — the
  epic text is its only occurrence.
- **Measured:** audio in this repo is delivered through the unified TTS capability (backend `audio`
  module, route key `ttsAudio`) and resolved per sentence for readers; there is no per-word asset store,
  and no `audio_asset_uri`-shaped field on `Word`.
- **Decided 2026-12-14 (owner):** **resolved reference, no new column.** Do **not** add an
  `audioAssetUri` / `audio_asset_uri` column. Each of the 200 `casualSpokenRank` words **resolves to an
  audio reference through the existing TTS capability** (`ttsAudio: "/v1/tts"`,
  `packages/shared-constants/src/index.js:9`), and that resolution is **asserted in the verification
  artifact** rather than assumed. Where the concrete assertion mechanism is genuinely unknown, 28.6
  records it as an implementation question for the architect instead of inventing a pipeline. The
  two-speed pre-generated asset set stays `deferred` and is assigned to **Epic 38 — Fast Casual Loop
  (recorded 2026-12-14)**; the speed parameter and asset store are an architect question at 38's BR.
- **Why:** a column plus a two-speed asset pipeline is new infrastructure wearing a metadata label, and
  the repo already answers "what does this word sound like" without storing a URI.
- **Unblocks:** 28.6 and AC3's audio half.

**D5 — The phoneme arc is a pure addition — 50 → 59 by adding nine rows — and `PinyinSyllable` parity
is measured, not regenerated.**

- **Conflict:** the epic says "18+32 → 21+38 = 59 … dropping `io`", implying a swap and a deletion.
- **Measured:** 50 rows today (18 initials + 32 finals = 6 simple + 13 compound + 13 nasal); **`io`
  never existed**, so nothing is dropped; nine rows are added (c, s, z; er, üan, ün, ueng, ê,
  apical-i) — the epic calls its own nine-item list "eight". Separately, `PinyinSyllable` holds 2,045
  rows and is what the quiz drills read (`AudioToPinyinAndToneStrategy`, `ToneJudgmentStrategy`), so a
  new phoneme does not reach practice until syllables exist for it.
- **Decided 2026-12-14 (owner):** **pure addition.** The arc is **50 → 59 by adding nine rows**
  (initials c, s, z; finals er, üan, ün, ueng, ê, apical-i), targeting **21 initials + 38 finals**.
  `io` is not dropped because it never existed — the "never existed" wording stands. `PinyinSyllable`
  parity is **measured by query** in the verification artifact; the **2,045 rows are not regenerated**.
- **Why:** nothing is deleted because nothing is there to delete, and rebuilding the syllable table from
  a phoneme assumption would replace a measured 2,045-row set with an invented one.
- **Unblocks:** 28.8 and 28.10 (the 59 literal).

**D6 — The `Character` frequency index is in scope as the epic's one migration; Core-300 is a query,
not a table.**

- **Conflict:** the epic's AC7 states `Character` "carries `@@index([frequencyRank])`"; it does not, and
  adding it is a migration on a 103,006-row table.
- **Measured:** no such index (`schema.prisma:264-271`); the only `frequencyRank` index is on `Word`
  (`:507`). `Character.frequencyRank` exists (`:235`) and is derived from per-character word counts
  (`build-word-character-junction.ts:186-191`), which makes the word "frequency" ambiguous without a
  comment.
- **Decided 2026-12-14 (owner):** **in scope as a migration.** Story 28.9 includes the schema migration
  adding `@@index([frequencyRank])` to `Character`, and Core-300 is a **query in the verification
  artifact** — not a new table and not a materialised set. The 80 radical records (radicals 21–100) are
  not authored here; they are assigned to **EXP-01 — post-v1 content expansion (recorded 2026-12-14)**.
- **Why:** the coverage and floor assertions in 28.1–28.3 read characters in frequency order, so the
  index has a caller, and a query cannot drift from `frequencyRank` the way a materialised set would.
- **Unblocks:** 28.9 and AC7.

### Decisions settled at Phase 0

1. **Syllabus targets and corpus states are recorded as two separate numbers, everywhere.**
   - Rationale: every contested premise in this epic (A2, A5, A9) has the same shape — a syllabus label
     quoted as a corpus state. A table that carries both columns makes the substitution visible; a
     single number cannot be corrected once it has been copied into a label, a test and a doc.
   - Alternatives considered: quote only the corpus figure (loses the product's claim); quote only the
     syllabus figure (the bug this epic exists to fix).
   - Implications: 28.1, 28.3 and 28.4 each record a pair; the verification artifact carries the same
     pairs; no doc in this epic prints a target as a count.

2. **Coverage becomes a gate assertion, not a build-time warning.**
   - Rationale: `build-word-entries.ts` already detects unresolved glyphs and warns (`:272,377`); the
     pipeline verifies everything except coverage. A warning no gate reads is a number nobody acts on,
     which is how "cross-linked" came to be assumed.
   - Alternatives considered: keep the warning and document it (no behaviour change); fail the build
     unconditionally (blocks unrelated content work).
   - Implications: 28.2 adds the check beside the existing FK/pair/sequence checks and states its
     verdict (fail vs report) explicitly; a report-only verdict must name its promotion story.

3. **Seed tags stay derived files, never hand-edited database state.**
   - Rationale: Epic 27 established the pattern — `character-tags.json` and `word-tags.json` carry a
     `derivedFrom` line, the writer is `sync-helpers.ts`, and a guard test recomputes each set from
     `frequencyRank`. A hand-edited row would survive one seed and vanish on the next.
   - Alternatives considered: fix rows in the database (non-idempotent); hand-maintain a curated list
     (unreproducible).
   - Implications: 28.5 and 28.6 change either the derivation or the writer, never the table; 28.10's
     gate asserts the seeded result, so a divergence between file and table fails.

4. **The five counts are verifier literals; the manifest is the record, not the source of truth.**
   - Rationale: the current script queries Prisma against in-memory literals and reads no manifest, so
     adding a manifest read would introduce a second authority. Keeping the literal authoritative and
     making the manifest agree turns a disagreement into a failure instead of a silent pass.
   - Alternatives considered: derive expectations from the manifest (a corrupt manifest then asserts
     itself); derive from the seed files (the verifier would test the input, not the database).
   - Implications: 28.10 adds `grammar-patterns.json` to `content/seed/manifest.json` and asserts
     agreement; the 26 existing unfiltered totals keep their expectations.

5. **No new lexical or dataset table is created for any of the five sets.**
   - Rationale: Core-300, the HSK 1–2 word set, the recognition set and the Top 200 are all filters over
     existing tables. A materialised set is a second source that drifts — the failure mode Epic 27 spent
     a story removing from `CharacterProgress`.
   - Alternatives considered: a `CoreCharacter` table; a generic membership table with rows per set.
   - Implications: 28.9 produces the Core-300 by query and records it in the verification artifact; 28.1
     and 28.3 define their sets by query too.

## Implementation Plan

1. **Record the settled D1–D6** (done 2026-12-14, in this file) and carry each resolution into the
   story that implements it — no story re-opens a decision.
2. **Fix the HSK 1–2 denominator** (28.1): the set by query over `WordHskLevel`, the ≥500 coverage floor
   asserted over the 1,261 junction rows, the overlap rule, and both count pairs (1,272/1,261 against
   500).
3. **Assert coverage** (28.2): words without junctions, words with unresolved glyphs, both counted in
   the verify path against the 500 floor, with a fixture that fires.
4. **Scope the recognition set and cite the writing subset's source** (28.3, 28.4): the ≥371 floor over
   599 labels, `CharacterHskLevel` as the definition, the artifact's source line for the 100.
5. **Prove the rank invariants on the seeded table** (28.5): 200 rows, 1–200, dense, unique, derived.
6. **Assert the resolved audio reference** (28.6) for all 200 words through the existing TTS capability
   (`ttsAudio`), with no column and the resolution recorded in the artifact.
7. **Tag grammar and expose the level filter** (28.7): all 21 rows level-tagged, `hskLevel` additive, the
   148 recorded as withdrawn and `deferred` to Epic 35 — HSK 1–2 grammar authoring (recorded 2026-12-14).
8. **Add the nine phonemes and measure syllable impact** (28.8): 21 + 38 = 59, `io` untouched,
   `PinyinSyllable` parity measured by query without regenerating the 2,045 rows.
9. **Add the character frequency index and record the Core-300 query** (28.9): one migration, one query,
   the radical rule stated as it is.
10. **Wire the gate** (28.10): five verifier literals, a packaged entry point, the negative test, the
    manifest entry.
11. **Write the verification artifact** with every count, query and exit code the seven ACs name, then
    the implementation mirror at Phase 3.

## Risks & mitigations

- Risk: **A story re-opens a settled decision and prunes 761 word tags or 228 character labels to reach
  a syllabus label.** — Severity: High
  - Mitigation: D1 and D2 settled both requirements as coverage floors (≥500 over 1,261 junction rows,
    ≥371 over 599 labelled characters), both numbers are recorded in the artifact before any edit, and
    `content/` stays the source, so a prune would be revertible by re-running the phase-2 generator;
    28.1's AC forbids deleting or re-tagging a `Word` row.
  - Rollback: regenerate the phase-2 files from `content/seed/phase1/` and re-seed — the tags are
    derived, so no authored data is lost.

- Risk: **An authoring request re-enters through 28.7 or Epic 35 despite D3.** — Severity: High
  - Mitigation: D3 withdrew the 148 from this epic and it is recorded as `deferred` to Epic 35 — HSK 1–2
    grammar authoring (recorded 2026-12-14); authoring is planned in 35's BR, not here, and 28.7's AC
    asserts no pattern is written.
  - Rollback: the pattern rows would be inserts from `grammar-patterns.json`; reverting the file and
    re-seeding prunes them.

- Risk: **The phoneme additions change the foundations pool and break a consumer that assumes 50 rows.**
  — Severity: Medium
  - Mitigation: 28.8 asserts the pool endpoint's payload after the addition; drills read
    `PinyinSyllable`, so they are covered by D5's measured syllable parity rather than by the phoneme
    count.
  - Rollback: delete the nine rows by `pinyin` value; the reference table is seeded from the file, so
    removing them from the file and re-seeding restores 50.

- Risk: **The seed-count gate becomes a blocker for unrelated content work**, because the script also
  asserts 26 unfiltered table totals. — Severity: Medium
  - Mitigation: 28.10 adds assertions without re-baselining any existing total; a pre-existing red is
    recorded in the artifact and not "fixed" by lowering an expectation.
  - Rollback: the five new assertions are additive lines; removing them restores today's behaviour.

- Risk: **`content/seed/manifest.json` and the verifier drift**, since the manifest already lacks
  `grammar-patterns.json`. — Severity: Medium
  - Mitigation: the manifest entry, the verifier literal and the seed-pipeline guide's table move in one
    commit; `npm run db:checksum` is re-run to regenerate the hash.
  - Rollback: the manifest is regenerated by `db:checksum`; nothing downstream reads the missing entry
    today.

- Risk: **The checksum generator records `0` for every object-rooted seed file, so the manifest cannot be
  trusted for those files until it is fixed — a pre-existing defect outside this epic's scope.** —
  Severity: Medium
  - Detail: `apps/backend/scripts/verify/verify-pipeline.ts:1022-1033` writes
    `Array.isArray(data) ? data.length : 0` for each phase-2 file, so a `npm run db:checksum` re-run with
    the current generator would record `0` for any object-rooted seed file
    (`character-tags.json`, `word-tags.json`, `quiz-formats.json`, `chengyu.json`,
    `grammar-patterns.json`) — and `grammar-patterns.json` has no manifest entry at all, while the
    committed manifest still carries `100` and `200` for the first two, values a re-run would replace with
    `0`.
  - Mitigation: 28.10 asserts nothing that depends on those entries — its agreement clause covers only the
    counts a per-file record can carry, and the verifier stays the truth; the generator is not modified by
    this epic.
  - Rollback: not applicable — no change is made to the checksum generator here.

- Risk: **The character index migration is applied to a 103,006-row table and a slow build surprises
  production.** — Severity: Medium
  - Mitigation: `@@index([frequencyRank])` is an additive `CREATE INDEX` with no rewrite; the migration
    is timed on a scratch database and the duration is recorded in the artifact.
  - Rollback: `DROP INDEX`; no data change, no column change.

- Risk: **The epic's "no new learning content" sentence is quietly contradicted by 28.7 or 28.9**, so the
  close phase finds an authoring epic wearing a dataset label. — Severity: Medium
  - Mitigation: neither story authors content; the 148 grammar patterns and the 80 radical records
    (radicals 21–100) are recorded as `deferred` with receivers named — Epic 35 — HSK 1–2 grammar
    authoring and EXP-01 — post-v1 content expansion (both recorded 2026-12-14) — and D3/D6 make the
    boundary explicit.
  - Rollback: not applicable — this is a writing rule, enforced by the story ACs.

## Implementation notes

- **Conventions:** follow [backend conventions](../../guides/conventions/backend.md) and, for schema
  work, [prisma-schema-changes](../../../.github/instructions/prisma-schema-changes.instructions.md).
  This epic's only migration is 28.9's `@@index([frequencyRank])`; D4 forbids an audio column, so no
  schema change lands for 28.6.
- **Seed pipeline:** the file → manifest → verify chain is documented in
  [seed-pipeline.md](../../guides/data/seed-pipeline.md); any new or re-counted file updates its
  table in the same commit. Content lives in `content/`, never in a runtime read.
- **Audio:** D4 chose the resolved reference, so the delivery path is
  [tts-audio-pipeline.md](../../guides/integrations/tts-audio-pipeline.md) — read it before writing the
  assertion 28.6 records, and record the assertion mechanism there rather than inventing a pipeline.
- **Canonical references:** [epic-28.md](../../planning/epics/epic-28.md) (binding scope),
  [epics-25-49.md](../../planning/epics-25-49.md) §Epic 28 and §A28 (re-pointed to 35),
  [Epic 27's BR](../epic-27-lexical-mastery-spine/README.md) (the rebase this epic inherits), and
  [business-model.md](../../business/business-model.md) MVP-02.
- **Pairing:** the implementation mirror at `docs/issue-implementation/epic-28-hsk-dataset/` is **not**
  created at Phase 1. Epic 27's mirror was created by its first build commit (story 27.1), not by its BR
  phase, and the only placeholder under `docs/issue-implementation/` is the deferred epic-49 README,
  added by the 2026-12-12 rescope commit — so the mirror opens at Phase 3 with the same ten file names
  as this directory. It now lives at
  [../../issue-implementation/epic-28-hsk-dataset/](../../issue-implementation/epic-28-hsk-dataset/README.md).
- **Deferrals and their receivers.** Statuses below use the epic vocabulary (`deferred`); every deferral
  now names a receiver (owner, recorded 2026-12-14), so the deferral register is closed and no item
  remains unassigned. _(Verified 2026-12-15: the receivers are now recorded in the receiving files —
  EXP-01 row in `epics-25-49.md`; `epic-29.md` `## Incoming from Epic 28 (recorded 2026-12-15)`;
  `epic-35.md`/`epic-38.md` incoming sections; `epic-36.md` `## Incoming from Epic 28 (recorded
2026-12-15)`. See `epic-28.md` `## Planning reconciliation (recorded 2026-12-15)`.)_

  | Deferred item                                                 | Status     | Receiver                                                                                                                                |
  | ------------------------------------------------------------- | ---------- | --------------------------------------------------------------------------------------------------------------------------------------- |
  | The 148 HSK 1–2 grammar structures (~127 authored patterns)   | `deferred` | **Epic 35 — HSK 1–2 grammar authoring (recorded 2026-12-14)** (withdrawn from this epic by D3, 2026-12-14)                              |
  | Radicals 21–100 (80 authored records beyond today's 20)       | `deferred` | **EXP-01 — post-v1 content expansion (recorded 2026-12-14)** (the validation rule and the Core-300 query land here; the records do not) |
  | Pre-generated per-word audio assets (native + learner speed)  | `deferred` | **Epic 38 — Fast Casual Loop (recorded 2026-12-14)** (D4 chose the resolved reference; no asset store is built by this epic)            |
  | The 57-distinct-word shortfall against the syllabus's 11,000  | `deferred` | Named in 28.1, not filled; content expansion → EXP-01 (post-v1)                                                                         |
  | The 117-character shortfall against the 3,088 ceiling         | `deferred` | Restated by 28.3, not filled; content expansion → EXP-01 (post-v1)                                                                      |
  | The syllabus writing list transcription (the 100)             | `deferred` | Epic 36 — `character-tags.json`'s `derivedFrom` line names it                                                                           |
  | The tone gate's own model (which does not exist yet)          | `deferred` | Epic 29                                                                                                                                 |
  | Measured spoken frequency replacing the `frequencyRank` order | `deferred` | Epics 35 and 38 — `word-tags.json`'s `derivedFrom` line names them                                                                      |

- **Gates at close:** Tier 1 on every story commit; Tier 2 at epic close; the verification artifact under
  `verification-artifacts/` (gitignored, so the committed record is 28.10's implementation); the full
  story set paired one-to-one with the implementation mirror.

## Close criteria, as met (2026-12-14)

- **Ten story pairs exist** — a BR story file and an implementation doc for each of 28.1–28.10 — with
  their ACs boxed and verifiers named, all ten reporting `completed`; the epic ACs AC1–AC7 are ticked
  above, each with a measured `_Verified` clause.
- **Evidence:** `verification-artifacts/epic-28-hsk-dataset.md` holds the queries, results and exit codes
  for the seven ACs — 1,261 junction rows / 1,244 distinct / 1,244 covered against the ≥500 floor, 100
  writing flags over 599 labels against the ≥371 floor, 200 dense ranks with 200/200 resolved TTS
  references, 21 grammar rows / 16 at L1–2, 50 → 59 phonemes with 2,045 syllables unchanged, the
  `Character_frequencyRank_idx` migration with its Core-300 `EXPLAIN`, and the five-count gate with its
  negative fixture. The committed record is the ten story implementation docs under
  [../../issue-implementation/epic-28-hsk-dataset/](../../issue-implementation/epic-28-hsk-dataset/README.md).
- **Gates:** Tier 1 PASS — `format:check`, `lint` (backend 0 errors; frontend 0 errors / 29 warnings),
  `lint:css`, `build`, `npm test`, targeted backend unit 2 files / 18 tests + integration 6 files / 42
  tests, and gate 21 `check:commit-message` (0 findings; 15 checked at the evidence pass, 16 including
  this close commit). Tier 2 PASS — `test:full` backend
  66 files / 742 tests and frontend 162 files / 1,226 tests, 0 failed; storybook 40 files / 158 tests plus
  registry-stories 39 and module-boundaries; page-inventory 20 entries, 18 conform / 2 diverge
  (`/learn`, `/learn/basic`) and unchanged (`UI: none`) — 2026-12-14 close snapshot; 21 entries,
  19 conforms, 2 diverges on 2026-12-15; design:lint; backend typecheck; backend-audit
  (no findings); design-parity; spine-parity; class-catalog (160 classes); solar-parity (25/25);
  validators (radicals clean, 21 grammar patterns, 55 idioms); closure (0 dangling, 0 cycles);
  `db:verify:pipeline:phase3` 16/16. Two **pre-existing reds** are recorded and neither comes from this
  branch: gate 17 `check:load` (only finding — skill `quality-gates-tier-2` 8,440 B against its 6,700 B
  registry budget) and `db:verify:counts` exit 1 on `❌ User 12 (expected 2, diff 10)` only (25/26 table
  totals ✅, all five dataset lines ✅, manifest agreement ✅).
- **Carry-forwards** are written into the receiving files, not only into this record: the ~127 grammar
  patterns → Epic 35 ([`epic-35.md`](../../planning/epics/epic-35.md), `## Incoming from Epic 28`), the
  two-speed audio assets and the live-synthesis probe question → Epic 38
  ([`epic-38.md`](../../planning/epics/epic-38.md), `## Incoming from Epic 28`), radicals 21–100 → EXP-01
  ([`epics-25-49.md`](../../planning/epics-25-49.md)), and the writing-list transcription → Epic 36
  (recorded under its `## Incoming from Epic 27`, 2026-12-13; dedicated `## Incoming from Epic 28
(recorded 2026-12-15)` added 2026-12-15). The close carry-forwards — the checksum
  generator's `entries: 0` defect, the `User` mismatch, the `check:load` red and the `typecheck:scripts`
  errors — are recorded in the implementation record's `### Carry-forward`.

> **Scope & verification reconciliation (recorded 2026-12-15, owner-approved fix pass).** **Epic 28 stays `completed`/closed and is not reopened**; dated history is preserved.
>
> - **Receiving records completed:** the 57-word and 117-character shortfalls are recorded in the EXP-01 row of [`epics-25-49.md`](../../planning/epics-25-49.md) (2026-12-15); the tone gate's own model → Epic 29 `## Incoming from Epic 28 (recorded 2026-12-15)`; measured spoken frequency → Epics 35/38 incoming; the writing-list transcription/1,100 characters → Epic 36 `## Incoming from Epic 28 (recorded 2026-12-15)`; the 28-6 AC4 report-only verdict promotion story → Epic 38 incoming.
> - **Verification honesty (2026-12-15):** three BR story ACs were ticked while the named verification was explicitly not performed — 28-2 AC6 (seed re-run not performed), 28-5 AC5 (no full re-seed; the seed is value-idempotent rather than zero-write), 28-8 AC5 (`npm run db:checksum` was not re-run). They are unticked and annotated as partial in the BR stories; the delivered implementation claims are unchanged and no false claim is made.
> - **Unowned architect questions/defects (dated note, no receiver assigned):** the pre-existing checksum-generator defect (`verify-pipeline.ts` writes `entries: 0` for object-rooted phase-2 seed files) and the filtered-counts manifest question (1,244 distinct / 1,261 junction rows of 11,042; grammar 16 of 21) remain **unowned architect questions** — recorded in the implementation README `### Carry-forward` (2026-12-15).
