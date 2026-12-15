---
purpose: "One canonical lexical item, four independent skill dimensions, a per-learner track, and the HSK 3.0 (2025-syllabus) rebase"
status: completed
last-verified: 2026-12-15
type: epic
---

# Epic 27: Lexical & Mastery Spine — One Word, Four Dimensions, a Track, and the HSK Rebase

## Epic Summary

**Goal:** make one word learnable four ways — `Word` as the canonical lexical item, `SrsCardState` gaining a
`skillDimension` and a widened key so a word holds `audio_spoken`, `digital_recognition`, `handwriting` and
`grammar_usage` independently, a per-learner `track` with an append-only switch history, and the HSK 3.0
counts rebased onto the 2025 syllabus — with **no user-visible surface** and no change to any existing
review flow's behaviour.

**Key Points:**

- **The migration is additive, but one clause of it is not portable.** `skillDimension` is nullable and the
  unique key widens from `(userId, itemType, itemId)` to `(userId, itemType, itemId, skillDimension)`.
  Postgres treats `NULL` as distinct in a unique index, so a nullable fourth column would accept **unlimited
  duplicate legacy rows** unless the index is `NULLS NOT DISTINCT`. Prisma cannot express that clause, so the
  migration is hand-edited and pinned by an empty `prisma migrate diff`.
- **`CharacterProgress` has zero writers today, and two Phase gates read it.** `checkCharacterCountGate`
  (≥500 characters, Phase 2→3) and `computeKnownWordRatio` (the Phase 3→4 comprehension gate) both filter
  `confidence > 0`, and nothing in `apps/backend/src` ever inserts or updates a row. Both gates are therefore
  **unreachable**, not merely strict. This epic's "exactly one writer" is what makes them reachable; the
  parity test is the proof that the writer and the projection cannot drift.
- **A27's re-verification moved the target.** The 2025 syllabus (released 2025-11-15, effective 2025-11-18)
  is **11,000 words / 3,088 characters**, with L1–6 cumulative word labels 300 / 500 / 1,000 / 2,000 / 3,600 /
  5,400. The corpus holds **11,092 rows / 10,943 distinct**, i.e. it is **57 distinct words short** of the
  standard. `10,943` is a repo-internal number, never the syllabus total; AC3 is a reconciliation that names
  the delta, not a target to reach.
- **"149 valid multi-level tags" is 99 tags and 50 duplicates.** Measured on
  [hsk-words.json](../../../content/seed/phase1/hsk-words.json): 139 words appear more than once; their 149
  extra rows split into **99 genuine second-level tags** (白 at L1 and L3, 本 at L1 and L6, 打 at L1, L4 and
  L5) and **50 same-level duplicates** (地 twice at L1 with different `hskNo`). A composite key therefore
  yields **11,042 rows**, not 11,092 — and the 50 duplicates need a decision, not preservation.
- **`hsk-word-counts.js` is wrong twice.** It holds the **2021-draft** cumulative values
  (500 / 1,272 / 2,245 / 3,245 / 4,316 / 5,456), and `getCumulativeWordCount` adds those values as if they
  were per-level, returning **17,034** at L6 where the file's own comment says 5,456 (characters: 6,300 vs
  1,800). It is exported from the shared-constants barrel and **consumed nowhere in `apps/`**, so the rebase
  must either name a consumer or scope itself to the constant.
- **The 100-character handwriting subset is derived, not invented.** The syllabus carries a
  _characters (writing)_ column distinct from _characters (recognition)_: 0 at L1, 100 at L2, 1,200 across all
  bands. `is_hsk_handwriting_subset = true` is a projection of that list; this epic scopes it to the L1–2
  hundred and hands the remaining 1,100 to the writing surface (epic 36).

**Status:** Completed

**Scope — two milestones (roadmap rule 3: the four widest epics are two gated milestones each):**

- **M1 — substrate.** `skillDimension` + widened key; `itemType: "word"` and the closed four-dimension set;
  `track` + append-only history; the single `CharacterProgress` writer and its parity evidence.
  _Stories 27.1–27.4._ **Gate:** the migration applies and reverts on a scratch database, the full suite is
  green before and after, and no existing review flow changes behaviour.
- **M2 — rebase.** The canonical 2025 count set and the `HSK_SYLLABUS` flag; `WordHskLevel` widened so the
  149 multi-level tags survive; the character corpus per-level labels and the three seed tags; the reader
  known-word re-point. _Stories 27.5–27.8, evidence in 27.9._ **Gate:** every number in the verification
  artifact reproduces from the corpus and matches the syllabus table, or is labelled unverified with its
  receiver.

**Out of scope, unchanged:** content above HSK 2 (epic 28); the writing surface (36); the pivot and bridge
(40, 41); `srs-core`/FSRS scheduling (34, 45); track-weighted queue composition (35, 38); the goal-based
router that writes `track` (30); any user-visible surface.

**PR:** TBD · **Branch:** `epic-27-lexical-mastery-spine` (created at Phase 3, story 27.1)

**Last Update:** December 15, 2026

> **Scope authority — A27, and what re-measuring it changed.**
>
> The binding text is [epic-27.md](../../planning/epics/epic-27.md) (the per-epic file wins over the
> [roadmap row](../../planning/epics-25-49.md); here they agree). Amendment **A27**
> ([epics-25-49.md](../../planning/epics-25-49.md)) overrides the epic body and adds two premises:
> _"re-verify the per-level counts against the official syllabus PDF (the audit could not load it), and drop
> any residual '2026 revision' language — there is no further revision."_
>
> **Measured against the tree on 2026-12-13, and against a secondary rendering of the syllabus:**
>
> | Premise A27 names            | Measured result                                                                                                                                                                                                                                                       |
> | ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
> | Per-level counts             | The tree's [hsk-word-counts.js](../../../packages/shared-constants/src/hsk-word-counts.js) matches the **2021 draft** exactly (500/1,272/2,245/3,245/4,316/5,456; chars 300/600/900/1,200/1,500/1,800). The 2025 syllabus differs at every band.                      |
> | The 3,088 / 10,943 pair      | `3,088` is corroborated as the syllabus's L7–9 cumulative **recognition** character total. `10,943` is not a syllabus figure: it is 11,092 corpus rows minus 149 multi-level duplicates, and it is **57 short of the syllabus's 11,000 words**.                       |
> | "2026 revision" language     | One occurrence in the entire tree, inside A27's own text. No code, seed, or `content/` file carries it. The BR rule is therefore a writing rule: say **"2025-syllabus aligned"**, never "2026 revision".                                                              |
> | "149 valid multi-level tags" | Measured: 139 duplicated words, 149 extra rows — **99** are genuine distinct-level tags and **50** are same-level duplicates at a different `hskNo`. The widened junction's correct size is **11,042** rows, so the epic's "149 preserved" is an overstatement of 50. |
> | Handwriting subset of 100    | Derived: the syllabus's _characters (writing)_ column is 0 at L1 and 100 at L2. The 100 is the syllabus's own L1–2 writing list, not a product guess.                                                                                                                 |
>
> **Numbers recorded from the 2025 syllabus** (secondary rendering of the official table; new / cumulative
> per band):
>
> | Band | Words (new / cum) | Characters recognised (new / cum) | Characters written (new / cum) |
> | ---- | ----------------- | --------------------------------- | ------------------------------ |
> | 1    | 300 / 300         | 246 / 246                         | 0 / 0                          |
> | 2    | 200 / 500         | 125 / 371                         | 100 / 100                      |
> | 3    | 500 / 1,000       | 284 / 655                         | 150 / 250                      |
> | 4    | 1,000 / 2,000     | 441 / 1,096                       | 150 / 400                      |
> | 5    | 1,600 / 3,600     | 431 / 1,527                       | 150 / 550                      |
> | 6    | 1,800 / 5,400     | 413 / 1,940                       | 150 / 700                      |
> | 7–9  | 5,600 / 11,000    | 1,148 / 3,088                     | 500 / 1,200                    |
>
> **What this epic does not claim:** the primary syllabus document is image-only and was not opened. Every
> figure above is corroborated by a secondary table whose row sums are internally consistent (371 = 246+125,
> 1,096 = 371+441, 3,088 = 1,940+1,148; 11,000 = 5,400+5,600; 1,200 = 700+500). Story 27.5 must record the
> primary-source check as an outcome, resolved or not, rather than assert the table as primary evidence.

> **Phase 2 gate — waived.** The owner lifted the design gate for this epic on 2026-12-13: the epic is
> `UI: none`, so there is no component set, no state list and no surface to preview. No design spec is
> produced; `.github/page-inventory.json` must be unchanged at close. The waiver is recorded here rather
> than in the phase skill because it is a property of this epic, not of the lifecycle.

## Background

**The state smell this epic exists to remove.** Three layers currently describe "how well the learner knows
a character": `ReviewItem` (Phase-1 flip-card rows, still the live writer for the vocabulary and pinyin item
types), `SrsCardState` (the scheduling row, unique on `(userId, itemType, itemId)`), and
`CharacterProgress` (a confidence column read by the progression gates). Only the first two have writers;
the third has none, so it is a projection with no source. Adding a fourth layer is the failure mode the epic
names; the fix is to make `CharacterProgress` the single projection of one dimension and give the SRS key
room for the other three.

**Why the key has to widen before anything else.** A word can be recognised in text but not written from
memory, and understood in a sentence but not produced aloud. Today those are one row, so rating one skill
overwrites the schedule of another. Widening the key is additive — no column is removed, `ReviewItem` keeps
every column and its behaviour, and the FSRS 4-state ladder, the interval-doubling semantics and the reserved
`vector` column are untouched — but it is the migration every later epic reads.

**Why the counts are in this epic rather than a content epic.** Every label the product prints (L1–6
cumulative counts, the 3,088 character ceiling, the N3 framing in epic 46) comes from one utility that
returns a number four times too large. Fixing the arithmetic without fixing the standard would ship a correct
function over the wrong syllabus, and fixing the standard without the arithmetic would ship the wrong numbers
faster.

**Why the reader re-point is here.** The Phase 3→4 gate calls two different definitions of "known": the
comprehension gate asks `CharacterProgress.confidence > 0`, while the reader asks `getUserKnownLevel` plus a
static per-word HSK level. Once the recognition dimension is the single source, both read the same thing —
which is also the only way the comprehension gate can ever pass.

**UI: none.** This epic adds no route, no component and no page. `.github/page-inventory.json` must be
unchanged; the design gate records "no surfaces" rather than a preview.

## User Stories

This epic consists of the following user stories:

1. **SRS Skill Dimension Migration** _(link to [`story-27-1-srs-skill-dimension-migration.md`](story-27-1-srs-skill-dimension-migration.md))_
   - As the platform, I want a nullable skill dimension on the scheduling row and a unique key that includes it, so that one word can hold four schedules without a rewrite of the existing review data.

2. **Word as a Subject and the Four-Dimension Set** _(link to [`story-27-2-word-subject-four-dimensions.md`](story-27-2-word-subject-four-dimensions.md))_
   - As a learner, I want my recognition of a word tracked separately from my recall of it aloud, its handwriting and its grammar use, so that progress in one skill is never erased by practising another.

3. **Learner Track and Append-Only History** _(link to [`story-27-3-learner-track-and-history.md`](story-27-3-learner-track-and-history.md))_
   - As the product owner, I want each learner to carry a track and an append-only record of every switch, so that epics 35 and 38 can compose a queue without inventing the learner's intent.

4. **Character Progress: One Writer and a Parity Proof** _(link to [`story-27-4-character-progress-single-writer.md`](story-27-4-character-progress-single-writer.md))_
   - As a learner, I want the phase gates to measure my actual character knowledge, so that a gate I have earned can finally pass instead of reading zero forever.

5. **HSK Counts and the Syllabus Flag** _(link to [`story-27-5-hsk-counts-and-syllabus-flag.md`](story-27-5-hsk-counts-and-syllabus-flag.md))_
   - As the product, I want the count utility to return the 2025 syllabus's numbers under a named flag, so that every label is either right for the syllabus we claim or explicitly labelled otherwise.

6. **Word–HSK Junction: Multi-Level Tags Survive** _(link to [`story-27-6-word-hsk-junction-multilevel.md`](story-27-6-word-hsk-junction-multilevel.md))_
   - As the data owner, I want a word tagged at two HSK levels to keep both rows, so that the corpus stops silently dropping 149 valid tags.

7. **Character Rebase and the Three Seed Tags** _(link to [`story-27-7-character-rebase-and-seed-tags.md`](story-27-7-character-rebase-and-seed-tags.md))_
   - As the product, I want the character corpus labelled with the 2025 per-level counts and the three study tags populated from a stated derivation, so that the handwriting subset, the casual-spoken ordering and the foundational anchors are data rather than prose.

8. **Reader Known-Word Re-Point** _(link to [`story-27-8-reader-known-word-repoint.md`](story-27-8-reader-known-word-repoint.md))_
   - As a reader, I want "known" to mean the same thing in the library and in the phase gate, so that the ratio I see and the gate I must clear cannot disagree.

9. **Docs and Verification Artifact** _(link to [`story-27-9-docs-and-verification-artifact.md`](story-27-9-docs-and-verification-artifact.md))_
   - As the next epic, I want the migration shape, the count arithmetic and the projection parity measured and recorded, so that nothing in 28–48 has to re-derive them.

## Story Breakdown Logic

This epic is divided into stories based on the following approach:

- **27.1 lands first and alone.** Every later story writes through the widened key; landing the migration
  after any dimension-aware code would mean two migrations instead of one, and the `NULLS NOT DISTINCT`
  question has to be answered before a single row is written against it.
- **27.2 is the contract on top of the migration.** It declares `itemType: "word"`, the closed dimension set
  and the write path; its AC2 integration test is the only place the four-dimension claim is _proved_ rather
  than asserted. 27.1 without 27.2 is a schema change with no caller; 27.2 without 27.1 cannot exist.
- **27.3 and 27.4 are independent of 27.2** and of each other, and are sequenced after it only so the epic
  has one schema band per milestone. 27.3 adds a nullable column and a log table; 27.4 adds a writer and
  removes the ambiguity about who owns `CharacterProgress`. Either can be reordered.
- **M2 starts at 27.5, which is pure arithmetic.** 27.6 (the junction) and 27.7 (the corpus labels) both read
  the count set 27.5 establishes, and 27.7's per-level labels are meaningless without it. 27.5 has no
  dependency on M1 and can be prepared in parallel.
- **27.7 needs 27.6's seed path** because both touch `content/seed/phase2/` and the manifest in one CI batch;
  re-deriving the manifest twice in one epic is how a hash drifts.
- **27.8 is last of the code stories** because it re-points a consumer onto a layer 27.2 and 27.4 create. It
  is the only story that can regress a shipped gate, so it runs after the layer it reads is proven.
- **27.9 closes:** it records the as-built deltas, the gate results, and the measurements the epic ACs name,
  and it is the file the next epic reads instead of re-running the pipeline.

Each story is independently committable on the epic branch; together they satisfy the six epic ACs plus the
`track` boundary item.

**Story table.**

| Story | Scope                                                                                                                                               | AC                | Depends on | Status    | Close criterion                                                                                    |
| ----- | --------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------- | ---------- | --------- | -------------------------------------------------------------------------------------------------- |
| 27-1  | `skillDimension String?`, 4-column unique with `NULLS NOT DISTINCT`, repository signatures, additive migration                                      | AC1               | —          | Completed | applies on a scratch DB; empty `migrate diff`; suite parity before/after                           |
| 27-2  | `itemType: "word"`, `SKILL_DIMENSIONS` closed set, dimension-aware upsert, review-queue type list                                                   | AC2               | 27-1       | Completed | integration test: four rows coexist, a write to one leaves the others byte-identical               |
| 27-3  | `PhaseGate.track` (nullable) + `LearnerTrackHistory` append-only + a service with no UI                                                             | boundary          | 27-1       | Completed | history is insert-only (no update/delete path); `null` reads as "not chosen", never as a default   |
| 27-4  | `CharacterProgress` written only by `digital_recognition`; projection recomputation; the two dead gates unblocked                                   | AC6               | 27-1, 27-2 | Completed | parity test after an arbitrary rating sequence; no other module writes the table; gates return > 0 |
| 27-5  | Count utility rewritten as new/cumulative pairs; 2025 + 2021-draft sets; `HSK_SYLLABUS` from config; primary-source record                          | AC3 (arithmetic)  | —          | Completed | `getCumulative*` returns 300…5,400 / 246…3,088 / 0…1,200; no double-sum; flag default documented   |
| 27-6  | `WordHskLevel @@id([wordId, hskLevel])`, generator preserves the 99 multi-level tags, 50 same-level dups resolved, manifest + verifier, delta named | AC3 (multi-level) | 27-5       | Completed | junction holds 11,042 rows; 白 keeps L1+L3; reconciliation table reproduces in the artifact        |
| 27-7  | Character per-level labels, 3,088 ceiling, `is_hsk_handwriting_subset` (100), `casual_spoken_rank` (200), `is_foundational_anchor`                  | AC4, AC5          | 27-6       | Completed | exactly 100 flagged with resolvable stroke reference; rank is the top 200 by `frequencyRank`       |
| 27-8  | `ProgressionService.computeKnownWordRatio` + `ReadersService.computeKnownWordIds` read the recognition dimension                                    | AC6 (consumer)    | 27-2, 27-4 | Completed | same learner yields the same answer in library and gate; no Phase-3 regression in the suite        |
| 27-9  | BR/impl pair, as-built record, the verification artifact (migration shape, 3,088/11,000/10,943 arithmetic, parity proof)                            | close             | all        | Completed | links resolve; system map regenerated; no invented numbers                                         |

## Acceptance Criteria

- [ ] **AC1 — The migration is additive and lossless.** `ReviewItem` keeps every column and stays the live
      legacy writer for Phase-1 item types; no existing review flow changes behaviour; the full suite is green
      before and after the migration. _Verify: the migration applies on a scratch database with
      `prisma migrate deploy`; the reversal (hand-written down SQL or `prisma migrate reset`) is recorded with
      the run; the suite's file/test counts are identical on both sides;
      `prisma migrate diff --from-migrations --to-schema-datamodel` (shadow database) prints "No difference
      detected"._ **Recorded 2026-12-15: remains open — the reversal was not executed (no scratch
      database); deferred verification gap, not delivered (same as 27-1 AC4). The additive migration
      itself applied and is proven (`prisma migrate deploy`, `NULLS NOT DISTINCT`, empty
      `prisma migrate diff`). Epic 27 stays closed/completed and is not reopened.**
- [x] **AC2 — A word holds four independent dimensions.** Writing `audio_spoken` for a word leaves the
      `digital_recognition` row's `intervalDays`, `nextReview` and `studyCount` unchanged, and all four rows
      coexist for one `(userId, "word", wordId)`. _Verify: a DB-backed integration test that inserts four
      dimensions, rates one, and re-reads the other three; plus a uniqueness test proving a duplicate
      `(userId, itemType, itemId, null)` is rejected._
- [x] **AC3 — Multi-level HSK tags survive, and the arithmetic is stated.** Seeding writes **11,042**
      `WordHskLevel` rows — 10,943 distinct words plus 99 genuine multi-level tags; a word tagged L1 and L3
      (白) keeps both; the 50 same-level duplicates are recorded and resolved rather than silently kept; the
      reconciliation table shows 11,092 source entries = 10,943 distinct + 99 multi-level + 50 duplicate,
      against the syllabus's 11,000 words, with the 57-word delta named and assigned. _Verify: the seed
      suite's junction case; the verification artifact's arithmetic; the seed-count verifier with updated
      expectations._
- [ ] **AC4 — Exactly 100 HSK L1–2 characters carry `is_hsk_handwriting_subset = true`,** each with a
      resolvable stroke reference, and no non-subset character is flagged. _Verify: a seed-time assertion on
      the count and the reference; a query returning zero rows outside the curated list; the full 1,200-entry
      writing list recorded as the source._ **As built: the 100 are a DERIVED L1–2 set (the syllabus writing
      list is image-only), and the stroke reference could not be validated offline (`hanzi-writer-data` is
      fetched from a CDN at runtime). Open on purpose; receiver: epic 36.** **Scope moved (recorded
      2026-12-15):** the 1,200-entry writing-list transcription and the stroke-resolution check → **Epic
      36**; the 117-character content gap → **Epic 28 → EXP-01** (recorded in the EXP-01 row of
      `epics-25-49.md`). Epic 27 stays closed/completed; this AC is not claimed as delivered.
- [x] **AC5 — `casual_spoken_rank` is populated for exactly the Top 200** and documented as derived from
      `frequencyRank`, not measured spoken frequency, **in the same commit that adds it.** _Verify: the data
      generator's comment and the [seed pipeline guide](../../guides/data/seed-pipeline.md) both carry the
      derivation; a test asserts the 200-row bound and monotonicity._
- [x] **AC6 — One writer for `CharacterProgress`, and the projection agrees.** A parity test over an
      arbitrary rating sequence shows `CharacterProgress` equals a recomputation from the recognition
      dimension; no other module writes the table; the character-count gate and the known-word ratio return
      non-zero for a learner with recognition rows. _Verify: the parity test, a source scan for writers, and
      the two gate tests._

## Architecture Decisions

1. **`skillDimension` is nullable, and the unique index is `NULLS NOT DISTINCT` (hand-edited migration).**
   - Rationale: the epic requires additive-only; a `NOT NULL` column with a sentinel would rewrite every
     existing row and put a fake dimension in the data. But Postgres treats `NULL` as distinct in a unique
     index, so a plain four-column unique would let a second `(user, type, id, NULL)` row through — the exact
     duplicate the key exists to prevent. The migration appends `NULLS NOT DISTINCT` to the generated
     `CREATE UNIQUE INDEX`.
   - Alternatives considered: a sentinel string (`"legacy"`) — rewrites data and lies about the model; four
     tables (one per dimension) — four schedulers and four query paths; application-level locking — not a
     constraint.
   - Implications: Prisma keeps generating `ON CONFLICT` on the four columns, so `upsert` still works; the
     hand-edited clause must survive the next `migrate dev`, which the empty `migrate diff` proves; Postgres
     ≥ 15 is required (Neon satisfies this; verify and record the version).

2. **`itemType: "word"` with `itemId = Word.id`; no second lexical table.**
   - Rationale: the pack's R-01/R-06 risks are what a parallel `LanguageItem` would create — two places for
     pinyin, meaning and HSK level to drift. `Word` is already the canonical row every other feature reads.
   - Alternatives considered: `LanguageItem` (a second lexical layer); one item type per skill per feature.
   - Implications: `"word"` joins the item-type vocabulary in the schema comment, the review queue's type
     list, and `SKILL_DIMENSIONS`; the FSRS ladder is untouched.

3. **`track` lives on `PhaseGate`, not `User`, and is nullable with an append-only history table.**
   - Rationale: `PhaseGate` is the per-learner progress record (one row per user, holding `currentPhase`) —
     the "learner record" BM-3 refers to. `User` is identity; putting pedagogy on it couples auth to
     teaching, and the retired epic-40 `LearnerProfile` is exactly the separate record that was dropped.
     Nullable because a learner who has not chosen must not be recorded as having chosen; the goal-based
     router (epic 30) writes the first value.
   - Alternatives considered: `User.track` (mixes identity and pedagogy); a `LearnerProfile` table (retired
     scope); a default of `standard_hsk` (fabricates a choice the learner never made).
   - Implications: consumers (35, 38) must treat `null` as "not chosen" and use a documented composition
     fallback; `LearnerTrackHistory` is insert-only, so a correction is a new row, never an update.

4. **`CharacterProgress` is a projection with exactly one writer: the `digital_recognition` dimension.**
   - Rationale: the three-layer smell is only removed by naming one source and one derived view. The writer
     updates the projection in the same transaction as the SRS row, so there is no reconciliation job and no
     window where the two disagree. The parity test compares the projection against a full recomputation, so
     drift is a test failure rather than a slow divergence.
   - Alternatives considered: a periodic sync job (two truths, one lag); deleting `CharacterProgress` and
     computing on read (breaks the two gate queries and their indexes); keeping all three layers and adding
     a fourth (the epic's explicit non-goal).
   - Implications: `ProgressionService` keeps reading the table unchanged; the writer must be the only
     `prisma.characterProgress.*` mutation in `apps/backend/src`, enforced by a source scan; the handwriting
     and grammar dimensions write SRS rows only.

5. **The three seed tags are indexed columns, not `metadata` JSON.**
   - Rationale: the composers in 35 and 38 filter on all three; Prisma cannot index a JSON path, so a
     metadata store would turn every composition query into a table scan. `Character.metadata` already exists
     but `Word` has no metadata column, and adding one to hold a filterable flag is worse than a column.
   - Alternatives considered: `Character.metadata` / a new `Word.metadata` (unindexable); a generic `Tag` join
     table (a mechanism for three known flags).
   - Implications: `Character.isHskHandwritingSubset Boolean @default(false)`,
     `Word.casualSpokenRank Int?`, `Word.isFoundationalAnchor Boolean @default(false)`, each indexed; values
     come from derived data files, never hand-edited in the database.

6. **Counts become new/cumulative pairs, and `HSK_SYLLABUS` selects the set.**
   - Rationale: the double-sum bug exists because one array served as both "per-level" and "cumulative". Two
     columns make the mistake unexpressible. The flag exists because the corpus is 2021-derived while the
     product claims the 2025 syllabus; a named selection is honest, a silent relabel is not. No flag
     infrastructure exists in `apps/` today, so the flag is a server-side constant resolved from config at
     module load — no new framework.
   - Alternatives considered: one cumulative array with a "do not sum" comment (the current bug); replacing
     the 2021 values in place (mislabels corpus rows that are genuinely 2021-tagged); a counts table in the
     database (no runtime consumer needs mutability).
   - Implications: `getCumulativeWordCount`/`getCumulativeCharCount` read the cumulative column directly;
     both sets ship in one module with the active one selected by the flag; `index.d.ts` is updated because
     the package is hand-typed.

7. **The reader's "known" and the gate's "known" become one definition, with a cold-start fallback.**
   - Rationale: `ReadersService` currently asks for a derived HSK level and `ProgressionService` asks for
     `CharacterProgress.confidence`; once the recognition dimension writes the projection, both can read the
     projection, and a learner with no SRS rows still needs a sensible answer — the derived level survives as
     the fallback, explicitly labelled as such.
   - Alternatives considered: leave the reader on the static level (two truths — the defect OI-1 step 5
     names); delete the derived-level path (a brand-new learner would read zero known words).
   - Implications: the re-point changes a shipped gate, so it is the last code story and runs with the
     Phase-3 suite in the same commit.

## Implementation Plan

1. Widen the key (27.1): `skillDimension String?` on `SrsCardState`, the four-column unique with
   `NULLS NOT DISTINCT`, repository signatures taking an optional dimension, migrate up/down proof.
2. Declare the subject and the dimensions (27.2): `itemType: "word"`, `SKILL_DIMENSIONS` as a closed set
   declared in `packages/shared-constants`, dimension-aware upsert, AC2 integration test.
3. Add the learner track (27.3): `PhaseGate.track`, `LearnerTrackHistory`, a service with insert-only
   history, no UI.
4. Make the projection truthful (27.4): the recognition dimension writes `CharacterProgress` in transaction,
   parity test, the two dead gates exercised.
5. Fix the arithmetic and name the standard (27.5): new/cumulative count sets, `HSK_SYLLABUS`, the
   primary-source outcome recorded.
6. Let multi-level tags survive (27.6): `@@id([wordId, hskLevel])`, seed 11,092, manifest and verifier
   updates, the reconciliation table.
7. Rebase the character corpus and populate the tags (27.7): per-level labels, 3,088 ceiling, the
   100-character subset, `casual_spoken_rank` Top 200, `is_foundational_anchor`.
8. Re-point the reader (27.8): ratio and known-word set read the recognition projection, derived level as the
   labelled fallback.
9. Record the evidence (27.9): the verification artifact with the migration shape, the count arithmetic and
   the parity output.

## Risks & mitigations

- Risk: **a nullable unique column silently accepts duplicate legacy rows**, because Postgres treats `NULL` as
  distinct. — Severity: High
  - Mitigation: `NULLS NOT DISTINCT` in the hand-edited migration; a uniqueness test that inserts the same
    `(userId, itemType, itemId, null)` twice and expects a constraint violation; `migrate diff` empty.
  - Rollback: revert the migration (drop the index, recreate the three-column unique) — the up migration
    rewrites no row, so the down migration is safe.

- Risk: **the 2025 writing-character list is only in the image-only syllabus PDF**, so the exact 100 cannot be
  transcribed and AC4 becomes unprovable. — Severity: High
  - Mitigation: transcribe from the appendix; if only the count is confirmable, flag a derived 100 (L1–2
    ordered by `frequencyRank` within the L1–2 set) and **label it derived in the data file and the guide**,
    then amend AC4 or carry the transcription forward to epic 36.
  - Rollback: set the derived rows back to `false` — the tag is additive and nothing in v1 reads it except 36.

- Risk: **the corpus is 57 distinct words short of 11,000**, and a "count fix" is mistaken for permission to
  invent 57 words. — Severity: High
  - Mitigation: 27.6 records the delta and assigns it to epic 28; the count utility reports the syllabus
    figure and the corpus figure separately; no synthetic word row is added.
  - Rollback: the reconciliation table is documentation — it is amended, never rewritten.

- Risk: **the junction widening changes `WordHskLevel` from 10,943 to 11,042 rows**, and the manifest hash,
  `verify-seed-counts.ts` and the phase-2 generator drift across commits. — Severity: Medium
  - Mitigation: the generator (phase1 → phase2), schema, seed path, manifest entry, verifier and the
    [seed pipeline guide](../../guides/data/seed-pipeline.md) table move in one commit; the seed suite proves
    idempotency on a re-run; the 50 same-level duplicates are resolved (one row per word per level) and the
    decision is recorded.
  - Rollback: revert the junction key and delete the 99 re-added rows by `(wordId, hskLevel)` — the source
    data file still holds them.

- Risk: **`CharacterProgress` gains a writer and two Phase gates that could never pass now can**, changing
  what a learner sees without a calibrated threshold. — Severity: Medium
  - Mitigation: the thresholds are unchanged; the epic only makes them measurable; quiz-failure → review and
    the P3→4 reachability question stay with epic 35 (A28) and are recorded as a deliberate hand-off.
  - Rollback: not writing the projection restores a permanently unreachable gate, so the "rollback" is the
    bug, not the fix.

- Risk: **the hand-edited migration drifts** the next time someone runs `prisma migrate dev`. — Severity:
  Medium
  - Mitigation: the empty `migrate diff` is a repeatable check named in 27.1's close criterion; a schema
    comment records why the clause is hand-edited.
  - Rollback: regenerate the migration from the schema and re-apply the clause; no data changes.

- Risk: **the flag becomes a second, unread configuration** (the utility has no consumer today). — Severity:
  Low
  - Mitigation: 27.5 must either name the consumer it serves or record "constant only, consumed by 46"
    explicitly; the story fails its close criterion without one of the two.
  - Rollback: none needed — an unread constant is the current state.

## Sources and what is still unverified

- Secondary rendering of the official HSK 3.0 (2025) syllabus table:
  <https://en.wikipedia.org/wiki/Hanyu_Shuiping_Kaoshi> § _HSK 3.0 (2025–Present)_ — reports the syllabus
  released 2025-11-15, effective 2025-11-18, trial exam 2026-01-31, speaking compulsory from L3, full rollout
  incomplete as of July 2026. Row sums were verified arithmetically in this epic's Phase 0.
- **Unverified:** the primary syllabus PDF (image-only; the 2026 audit could not load it). The per-level
  _writing_ list (the 100) is a count, not a transcription. Story 27.5 records the primary-source attempt and
  its outcome; nothing here claims the PDF was read.

## Implementation notes

- **Migration safety:** follow [prisma-schema-changes](../../../.github/instructions/prisma-schema-changes.instructions.md).
  The up migration is pure DDL plus one nullable column — no backfill, no rewrite.
- **Seed pipeline:** the file → manifest → verify chain is documented in
  [seed-pipeline.md](../../guides/data/seed-pipeline.md); any new or re-counted file updates its table.
- **Shared constants:** `packages/shared-constants` is a hand-typed JS package — every new export needs a line
  in `src/index.js` **and** `src/index.d.ts`.
- **Canonical references:** [epic-27.md](../../planning/epics/epic-27.md) (binding scope),
  [epics-25-49.md](../../planning/epics-25-49.md) §A27 + §Epic 27,
  [open-items OI-1](../../planning/open-items-oi-1-10.md) (the concrete 27-M2 ordering: data files → seed →
  code/flag → UI labels → reader ratio), and [business-model.md](../../business/business-model.md) BM-4 / L7 /
  BM-3.
- **Deferrals and their receivers** (Phase 0 gate: nothing deferred is homeless):

  | Deferred item                                             | Receiver                                                                                                                                                                                |
  | --------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
  | The 1,100 writing characters above L2                     | Epic 36 (writing surface) — content arrives via epic 28; transcription + 1,100 writing characters (scope moved 2026-12-15: 27-7 AC1/AC3 + AC4 list transcription → Epic 36)             |
  | The 57-word corpus delta against the syllabus's 11,000    | Epic 28 (content completion) → recorded in EXP-01 (2026-12-15)                                                                                                                          |
  | Track-weighted queue composition reading `track`          | Epics 35, 38 (Epic 38 `## Incoming from Epic 27 (recorded 2026-12-15)` added)                                                                                                           |
  | The goal-based router that writes the first `track` value | Epic 30 (closed on M1 scope 2026-12-15)                                                                                                                                                 |
  | P3→4 gate calibration once the ratio is measurable        | Epic 35 (A28)                                                                                                                                                                           |
  | L7–9 label surface and HSK exam-prep framing              | Epic 46 (consumes the rebased data; dependency line now lists 27, 28, 30 — 2026-12-15)                                                                                                  |
  | A settings surface for the syllabus flag, if one lands    | Epic 30 deferred Q7 (2026-12-15) — explicit owner **Epic 37** (settings surface / configurable target); **Epic 46** consumes the per-learner `syllabusPreference` (recorded 2026-12-15) |
  | FSRS scheduling over the four dimensions                  | Epics 34, 45                                                                                                                                                                            |

- **Gates at close:** Tier 1 on every story commit; Tier 2 plus `backend-audit` at epic close; the
  verification artifact at `verification-artifacts/epic-27-lexical-mastery-spine.md` (gitignored — the
  committed record is story 27.9's implementation).
- **Pairing:** the mirrored implementation set lives at
  [../../issue-implementation/epic-27-lexical-mastery-spine/](../../issue-implementation/epic-27-lexical-mastery-spine/README.md).

## Close criteria, as met (2026-12-13)

- **Nine story pairs exist** with their ACs boxed and verifiers named; all nine report `completed`.
- **Epic AC4 and two story boxes stay open and are annotated**, not silently ticked: AC4's stroke reference,
  27.1's migration reversal (needs a scratch database) and 27.7's label reconciliation (needs the syllabus list).
  _(Recorded 2026-12-15: Epic AC1 is also unticked — its reversal clause is the same unexecuted scratch-DB
  reversal; see the scope reconciliation note below.)_
- **Evidence:** `verification-artifacts/epic-27-lexical-mastery-spine.md` holds the migration shape, the
  `NULLS NOT DISTINCT` proof, the 11,042-row junction arithmetic, the 100 / 200 / 100 tag counts and the
  projection-parity output; story 27-9's implementation is the committed summary.
- **Gates:** full frontend 162 files / 1,226 tests; full backend 63 / 718; build exit 0; lint 0 errors;
  `check:doc-links` 0 new; `check:system-map` PASS. Pre-existing reds (`User 12 vs 2`, `check:load` always-on
  +1,428 B) are recorded in the artifact and are not from this branch.
- **Carry-forwards** are written into the receiving epic files (28, 30, 35, 36, 46), not only into this table. _(Recorded 2026-12-15: Epic 38 added for track-weighted composition — `## Incoming from Epic 27 (recorded 2026-12-15)`; Epics 34/45 for FSRS scheduling; Epic 37/46 for the Q7 settings surface.)_

> **Scope reconciliation (recorded 2026-12-15, owner-approved fix pass).** Epic 27 stays `completed`/closed (not reopened); dated history is preserved.
>
> - **Epic AC4 — scope moved, not delivered.** The untranscribed 1,200-entry writing list and the stroke-reference check (CDN `hanzi-writer-data`) move to **Epic 36**; the 117-character content gap moves to **Epic 28 → EXP-01** (recorded in the EXP-01 row of `epics-25-49.md`, 2026-12-15). Story 27-7 AC1/AC3 stay unticked as scope-moved; 27-7 AC4 is unticked and split (derived 100 delivered; source-list transcription → Epic 36).
> - **Epic AC1 and 27-1 AC4** — the migration reversal on a scratch DB remains an open/deferred verification gap — not delivered. Epic AC1 was unticked 2026-12-15 to match 27-1 AC4 (the additive migration applied and is proven; the reversal was not executed — no scratch database).
> - **27-9 AC5 corrected** (unticked 2026-12-15): PR/Merge/Key Commit stay literal `TBD` at close.
> - **Internal status contradictions corrected in the pack (2026-12-15):** BR story bodies 27-3…27-9 read `Completed` (matching front-matter/README), implementation story headers 27-1…27-8 read `Completed` with the earlier "In Progress — awaiting the commit gate" text preserved as history, and the implementation README 27.9 row reads `Completed`.
> - **Review findings pass (recorded 2026-12-15):** the 12 Code Reviewer findings on commit `854aa426` (3 HIGH, 6 MEDIUM, 3 LOW) are fixed across the epics 27–30 planning/BR/impl docs; epic-27/28/30 stay closed, 29 stays in-progress/not closed. Doc checks on this commit: `format:check` exit 0 (all matched files use Prettier code style); `check:doc-links` exit 0 (128 current = 128 baseline, 0 new, 0 stale, 729 scanned); `check:system-map` PASS; `check:registry-stories` exit 0 (39 shared components PASS); `check:page-inventory` exit 0 (21 entries, 19 conforms, 2 diverges); `check:commit-message` subject pre-checked exit 0 and re-run post-commit. Logs under `logs/docs-reconcile-*.log` (gitignored, local).
> - **Second review findings pass (recorded 2026-12-15):** the residual findings on commit `d25442b3` (1 HIGH, 8 MEDIUM, 2 LOW) are fixed across the epics 27–30 planning/BR/impl docs, plus a systematic sweep of stale pre-change line citations (schema.prisma, sync-helpers, LearnerTrack service/repository, shared-types, shared-constants, seed step) and dated snapshot annotations (counts and pre-change measurements); epic-27/28/30 stay closed, 29 stays in-progress/not closed. Doc checks on this commit: `format:check` exit 0 (all matched files use Prettier code style); `check:doc-links` exit 0 (128 current = 128 baseline, 0 new, 0 stale, 729 scanned); `check:system-map` PASS (no linkage/count-truth findings); `check:registry-stories` exit 0 (39 shared components PASS); `check:page-inventory` exit 0 (21 entries, 19 conforms, 2 diverges). Logs under `logs/docs-reconcile2-*.log` (gitignored, local).
