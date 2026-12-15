---
purpose: "Epic 28 implementation design spec — per-story files, exact assertions/queries, commit boundaries and the measured baseline for the HSK 1–2 + Top 200 dataset"
status: completed
last-verified: 2026-12-15
type: epic
---

# Epic 28: HSK 1–2 + Top 200 Dataset — Implementation

**BR Reference:** [`docs/business-requirements/epic-28-hsk-dataset/README.md`](../../business-requirements/epic-28-hsk-dataset/README.md)

**Status:** Completed — stories 28.1–28.10 implemented, committed and reviewed; this file is the design spec and close record, each story's implementation doc is the committed evidence

**Last Update:** December 15, 2026

---

## Epic Summary

**Goal:** ship the Epic 28 dataset proof — the HSK 1–2 word and character denominators, the 100-character
writing-subset citation, the Top 200 rank invariants and resolved audio reference, the grammar level
queryability, the 59-phoneme addition, the `Character` frequency index and the five-count seed gate —
as assertion, query, citation and one nine-row seed addition, with no new learning content and no UI.

**Key Points:**

- **Only five commits change tracked code/content beyond their implementation doc:** 28.2 (coverage check
  - unit test), 28.7 (seed-time grammar `hskLevel` assertion + tests), 28.8 (nine phoneme rows + manifest +
    test), 28.9 (one index migration + schema comment + DB test), 28.10 (seed-count gate + fixture test).
    **28.1, 28.3, 28.4, 28.5 and 28.6 are artifact-only records** (queries run against a seeded database and
    recorded in the gitignored verification artifact and restated in the story's implementation doc).
- **`UI: none`.** No route, component, page or page-anatomy ledger entry changes.
  `.github/page-inventory.json` must be untouched at close. There is no design gate / preview.
- **One schema migration only (28.9).** `@@index([frequencyRank])` on `Character`, hand-written like the
  Epic 27 migrations because `prisma migrate dev` refuses on this repo. No column is added anywhere;
  `audioAssetUri` / `audio_asset_uri` stays withdrawn.
- **No content authoring.** 127 grammar patterns → Epic 35; 80 radical records (radicals 21–100) → EXP-01;
  two-speed audio assets → Epic 38; the 57-word and 117-character shortfalls stay named, not filled.
- **Nothing is pruned or re-tagged.** `Word` stays 10,943, `WordHskLevel` 11,042 (1,261 at L1–2),
  `CharacterHskLevel` 2,971 (599 at L1–2), 100 writing flags, 200 casual ranks, 2,045 syllables.

## Technical Overview

### Pre-epic measured baseline (re-verified against the tree on 2026-12-14, branch `epic-28-hsk-dataset`)

Every number below was re-read from the file named in the Evidence column before the stories landed;
where the BR story differs, the difference is listed under **Measured disagreements** and the design
applies the measured value. Post-story state is recorded in each story's implementation doc (e.g.
`PinyinPhoneme` = 59 after 28.8, `Character.frequencyRank` indexed after 28.9, `verify-seed-counts.ts`
packaged with `db:verify:counts` after 28.10).

| Fact                                                                    | Measured value                                                                                                                                               | Evidence                                                 |
| ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------- |
| `Word` / `WordHskLevel`                                                 | 10,943 / 11,042                                                                                                                                              | `content/seed/phase2/words.json`, `word-hsk-levels.json` |
| HSK 1–2 junction rows                                                   | 1,261 = 497 L1 + 764 L2 over **1,244 distinct words** (17 words carry both L1 and L2)                                                                        | `word-hsk-levels.json`                                   |
| HSK source rows                                                         | 11,092 = 500 L1 + 772 L2 (level split)                                                                                                                       | `content/seed/phase1/hsk-words.json`                     |
| `WordCharacter`                                                         | 21,715 junction rows; **all 10,943 words** have ≥1 row; **1,244/1,244 L1–2 words covered** (0 unlinked, 0 unresolved glyph)                                  | `word-characters.json`, `characters.json`                |
| `Character` / `CharacterHskLevel`                                       | 103,006 characters / 2,971 labels (L1 300 · L2 299 · L3 300 · L4 301 · L5 300 · L6 300 · L7 1,171); L1–2 = 599                                               | `characters.json`, `character-hsk-levels.json`           |
| Writing-subset flags                                                    | 100 ids, all L1–L2                                                                                                                                           | `character-tags.json` + `study-tags-seed.test.ts`        |
| Top 200 casual ranks                                                    | 200 rows, ranks 1..200, 200 distinct, 0 null; all 200 ranked words are L1–2                                                                                  | `word-tags.json`, `word-hsk-levels.json`                 |
| `GrammarPattern`                                                        | 21 rows — L1 8 · L2 8 · L3 2 · L4 3 — all HSK-tagged (L1–2 = 16)                                                                                             | `grammar-patterns.json`                                  |
| `PinyinPhoneme`                                                         | 50 rows — 18 initials + 32 finals (6 simple + 13 compound + 13 nasal); `io` absent (pre-epic; 59 after 28.8)                                                 | `pinyin-phonemes.json`                                   |
| `PinyinSyllable`                                                        | 2,045 rows; contains `c` 85, `s` 85, `z` 85; `er` 5, `üan` 5, `ün` 5; `ueng`/`ê`/apical-i 0; **`io` 5 rows**                                                 | `pinyin-syllables.json`                                  |
| `Character` `frequencyRank`                                             | 2,971 non-null, ranks 1..2,971 (exactly 300 at rank ≤ 300); **no `@@index([frequencyRank])`** (pre-epic; added by 28.9)                                      | `characters.json`, `schema.prisma:227-271`               |
| Radicals                                                                | 20 records                                                                                                                                                   | `content/radicals/radicals.json`, `phase2/radicals.json` |
| `audioAssetUri` / `audio_asset_uri` in `apps/`, `content/`, `packages/` | **0 matches** (docs excluded)                                                                                                                                | repo grep                                                |
| `verify-seed-counts.ts`                                                 | 26 literal table totals; **no npm script**; **no manifest read**; never sets a non-zero exit code on mismatch                                                | `apps/backend/scripts/verify/verify-seed-counts.ts`      |
| `content/seed/manifest.json`                                            | 28 phase-2 files; `pinyin-phonemes.json` 50; `character-tags.json` 100; `word-tags.json` 200; **`grammar-patterns.json` absent** (and `chengyu.json` absent) | `manifest.json`                                          |
| Epics 35 measured-premise block                                         | present in `epic-35.md` dated 2026-12-14, incl. `## Incoming from Epic 28`                                                                                   | `docs/planning/epics/epic-35.md`                         |

### Measured disagreements with the BR stories (design applies the measured fact)

1. **28.8 AC3 field-set list.** The story lists twelve fields as "the same field set as the existing 50".
   Measured: existing **initials** carry exactly those 12 keys; existing **finals** carry only 7
   (`id`, `pinyin`, `type`, `category`, `toneVariants`, `pronunciationGuide`, `phonemeType`) and omit
   `ipa`, `description`, `mouthPosition`, `voiced`, `aspirated`, `commonIssues`; `toneVariants` is a field
   the AC list itself omits. The design (below) gives every new row the AC's 12 named keys plus
   `toneVariants` on the six finals, and defines which keys are required non-empty.
2. **28.10 AC4 "`npm run db:checksum` is re-run".** Measured: the checksum generator writes
   `entries: Array.isArray(data) ? data.length : 0` for every phase-2 file
   (`verify-pipeline.ts:1022-1033`), so a re-run would replace the committed `character-tags.json: 100` and
   `word-tags.json: 200` with `0`, and write `0` for object-rooted `grammar-patterns.json`. The generator
   is not modified here (epic risk); the manifest must be hand-corrected for the object-rooted entries
   after any checksum run.
3. **28.10 AC5 "the 26 existing unfiltered totals keep their current expectations".** Measured: one of the
   26 is `PinyinPhoneme: 50`, which **must** become `59` once 28.8 lands (it is one of the five counts).
   The other 25 keep their current literals; no unrelated total is re-baselined. Also the current script
   has **no non-zero exit path** on mismatch — AC1 requires adding one.
4. **28.2 "beside the existing FK, pair-uniqueness and sequence-order checks (`verify-pipeline.ts:390-421`,
   `:674-746`)".** Measured: those blocks are **Phase 2 seed-file** checks (C1–C3 cross-file refs and
   DQ2–DQ4 pair/sequence order), not database checks. 28.2's own rule says the check reads the database, so
   it lands in `verify-pipeline.ts` **Phase 3** (the DB-vs-JSON phase), beside
   `representative-invariant.ts`'s DB invariant check.
5. **28.10 "seed-pipeline guide ... the manifest table this story updates".** Measured:
   `docs/guides/data/seed-pipeline.md` has **no manifest table** — it mentions `content/manifest.json` only
   in §8. The guide edits are the runbook command and the `PinyinPhoneme` count row (50 → 59).
6. **28.1/28.2 "coverage over the 1,261 junction rows" vs "coverage measured per word".** Measured:
   1,261 is junction rows; the distinct-word denominator is **1,244** (17 words carry both L1 and L2).
   Coverage is measured per word: **1,244 covered / 1,244 distinct**, asserted against the **≥500 word
   floor**; 1,261 is reported as the junction total beside it.
7. **28.8 "`io` never existed".** True for `PinyinPhoneme` (0 rows). Measured: `PinyinSyllable` carries
   **5 rows with final `io`** (`ps_01971..01975`, yō..yo). They are syllables and must not be touched; the
   `io` absence check is over `PinyinPhoneme` only.

### Story order, dependency graph and commit boundaries

One commit per story. Branches: working branch `epic-28-hsk-dataset`. Suggested subjects follow
`<type>(story-28-N): <lowercase description>` (≤72 chars, enforced by gate 21
`npm run check:commit-message`).

```
28.1 ──► 28.2
28.3 ──► 28.4
28.5 ──► 28.6
28.7  (independent)
28.8  (independent; manifest phoneme count lands before 28.10 reads it)
28.9  (independent; the epic's only migration)
28.10 (last — asserts the outputs of all nine)
```

| Story                                                   | Depends on | Commit subject (≤72)                                             | Tracked files in the commit (besides the story implementation doc)                                                                                                                                                                                                                                                           |
| ------------------------------------------------------- | ---------- | ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [28.1](story-28-1-hsk-1-2-word-scope.md)                | —          | `docs(story-28-1): record HSK 1-2 word scope and floor`          | **none** (artifact-only; implementation doc is the committed record)                                                                                                                                                                                                                                                         |
| [28.2](story-28-2-word-character-coverage.md)           | 28.1       | `feat(story-28-2): add HSK 1-2 word-character coverage check`    | `scripts/verify/word-character-coverage.ts` (NEW), `scripts/verify/verify-pipeline.ts`, `scripts/__tests__/word-character-coverage.test.ts` (NEW)                                                                                                                                                                            |
| [28.3](story-28-3-recognition-character-scope.md)       | —          | `docs(story-28-3): record recognition character scope and floor` | **none**                                                                                                                                                                                                                                                                                                                     |
| [28.4](story-28-4-writing-subset-source.md)             | 28.3       | `docs(story-28-4): cite writing subset source and count`         | **none**                                                                                                                                                                                                                                                                                                                     |
| [28.5](story-28-5-top-200-casual-rank.md)               | —          | `docs(story-28-5): prove Top 200 casual rank invariants`         | **none**                                                                                                                                                                                                                                                                                                                     |
| [28.6](story-28-6-top-200-audio-metadata.md)            | 28.5       | `docs(story-28-6): record Top 200 resolved TTS audio reference`  | **none**                                                                                                                                                                                                                                                                                                                     |
| [28.7](story-28-7-grammar-hsk-tagging.md)               | —          | `feat(story-28-7): assert grammar hskLevel and level filter`     | `prisma/seed.ts`, `tests/integration/grammar-seed.test.ts`, `tests/integration/grammar-api.test.ts`, `src/modules/grammar/nest/__tests__/grammar-nest.controller.test.ts` (NEW)                                                                                                                                              |
| [28.8](story-28-8-pinyin-phoneme-layer.md)              | —          | `feat(story-28-8): add nine pinyin phonemes to reach 59`         | `content/seed/phase2/pinyin-phonemes.json`, `content/pinyin/pinyin.json`, `content/seed/manifest.json`, `prisma/schema.prisma` (comment only), `prisma/seed.ts` (comment only), `tests/integration/foundations-service.test.ts`, `tests/integration/pinyin-phonemes-seed.test.ts` (NEW), `docs/guides/data/seed-pipeline.md` |
| [28.9](story-28-9-character-index-core-300-radicals.md) | —          | `feat(story-28-9): add Character frequencyRank index migration`  | `prisma/schema.prisma`, `prisma/migrations/20261214120000_add_character_frequency_rank_index/migration.sql` (NEW), `tests/integration/character-frequency-index.test.ts` (NEW)                                                                                                                                               |
| [28.10](story-28-10-seed-count-gate.md)                 | 28.1–28.9  | `feat(story-28-10): add five dataset counts to seed-count gate`  | `scripts/verify/verify-seed-counts.ts`, `scripts/__tests__/verify-seed-counts.test.ts` (NEW), `scripts/__tests__/fixtures/verify-seed-counts.reduced.json` (NEW), `package.json` (backend), `content/seed/manifest.json`, `docs/guides/data/seed-pipeline.md`                                                                |

> Paths in the table are relative to `apps/backend/` except `content/…` and `docs/…`, which are repo-root
> paths (so `scripts/verify/verify-pipeline.ts` = `apps/backend/scripts/verify/verify-pipeline.ts`, and
> `prisma/seed.ts` = `apps/backend/prisma/seed.ts`; the only repo-root script this spec names is
> `scripts/validate-radical-content.ts`, written in full where cited). Every story's own implementation doc lives at
> `docs/issue-implementation/epic-28-hsk-dataset/<same basename as its BR story>.md` (created when the story
> is built). The shared verification artifact is `verification-artifacts/epic-28-hsk-dataset.md`
> (gitignored — the committed record is the story implementation doc plus 28.10's implementation).

## Architecture Decisions

| #    | Decision                                                                                                                                                                                                   | Rationale / alternatives rejected                                                                                                                                                                                                                                                             |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A-1  | **Artifact-only proof for 28.1, 28.3, 28.4, 28.5, 28.6** — no runtime code, no columns, no tables                                                                                                          | The corpus already holds the data (D1–D4); adding code would be a new layer with no caller. The queries are reproducible from the verify artifact.                                                                                                                                            |
| A-2  | **28.2 coverage logic as a pure helper beside `representative-invariant.ts`, invoked from `verify-pipeline.ts` Phase 3**                                                                                   | Matches the existing shared-pure-helper + Phase-3 DB-check pattern; unit-testable with a fixture; `verify-pipeline.ts` already exits 1 on any `fail()`. Rejected: a build-time warning (no gate reads it) and a new standalone script duplicating the verify path.                            |
| A-3  | **28.2 verdict is `fail`, not report-only**                                                                                                                                                                | Today's seeded data is 1,244/1,244 covered (0 unlinked, 0 unresolved), so a fail verdict is green on the real corpus and needs no promotion story.                                                                                                                                            |
| A-4  | **28.7 seed-time assertion lives in `seed.ts` post-seed grammar block (throws on a NULL `hskLevel`) and is tightened in `grammar-seed.test.ts` + `grammar-api.test.ts` + a new Nest controller unit test** | AC1 says "asserted at seed time" and "over the seeded table"; the existing integration test currently _allows_ `null` (`p.hskLevel === null \|\| …`). The authoring validator `scripts/validate-grammar-content.ts` keeps its `null`-allowed rule (its unit test pins it) and is not changed. |
| A-5  | **28.8 nine rows added to BOTH `content/pinyin/pinyin.json` (authoring source) and `content/seed/phase2/pinyin-phonemes.json` (seed source)**                                                              | `build-reference-tables.ts` regenerates `phase2/pinyin-phonemes.json` from `content/pinyin/pinyin.json`; editing only the phase-2 file would be silently undone by a re-run. Seed file stays the runtime-independent source.                                                                  |
| A-6  | **28.8 apical-i uses `pinyin: "-i"` and `phonemeType: "final"`**                                                                                                                                           | `@@unique([phonemeType, pinyin])` forbids a second `"i"`; `"-i"` is the standard written apical-final mark and distinct from `fin_i` (`"i"`). Ids follow the existing ASCII `fin_*`/`init_*` convention (`fin_v` = ü, `fin_ve` = üe → `fin_van` = üan, `fin_vn` = ün).                        |
| A-7  | **28.6 mechanism is a route-level resolved-reference assertion (artifact-only)**                                                                                                                           | D4 settled resolved reference, no column. The existing capability's deterministic input gate (`isHanziText`, 1..`audioConfig.maxWords` words) + route `POST /v1/tts` (`ROUTE_PATTERNS.ttsAudio`) is the existing code path; a 200-call live synthesis loop is not built here.                 |
| A-8  | **28.9 migration is hand-written (`CREATE INDEX`, not `CONCURRENTLY`) following the Epic 27 precedent**                                                                                                    | `20261213234000_add_study_tags/migration.sql` and the other Epic 27 migrations document that `prisma migrate dev` refuses to run on this repository. Non-concurrent `CREATE INDEX` is transactional and additive on a 103,006-row table.                                                      |
| A-9  | **28.10 makes `verify-seed-counts.ts` a pure evaluator + CLI with a `--actual <fixture>` seam and a real exit code**                                                                                       | The script today never exits non-zero on mismatch and has no testable seam. The fixture test reduces one count and expects a non-zero exit; the manifest stays the record, expectations stay in code.                                                                                         |
| A-10 | **28.10 manifest agreement covers only the three file-representable counts (59 phonemes, 100 flags, 200 ranks); the two filtered counts are recorded as an architect question**                            | `manifest.json` stores only per-file `{entries, sha256}`; teaching the checksum generator filtered counts is out of scope (28.10 Business Rule 6).                                                                                                                                            |

## Technical Challenges & Solutions

### Challenge 1 — checksum generator writes `0` for object-rooted phase-2 files

`verify-pipeline.ts:1022-1033` computes `entries = Array.isArray(data) ? data.length : 0`. Object-rooted files
(`character-tags.json`, `word-tags.json`, `quiz-formats.json`, `grammar-patterns.json`, `chengyu.json`)
would be recorded as `0` on a re-run. **Solution:** leave the generator unchanged (epic risk); after any
`npm run db:checksum` run, restore the four object-rooted entries (100 / 200 / 40 / 21), record the diff in
the artifact, and let the agreement check read the restored manifest. The agreement check covers only the
three file-representable counts.

### Challenge 2 — existing tests pin the pre-epic counts

`tests/integration/foundations-service.test.ts:30-32` asserts `initials.length === 18` and
`finals.length === 32`; `tests/integration/grammar-seed.test.ts` allows `hskLevel === null`; the grammar
repository/service unit tests do not exercise the HTTP layer. **Solution:** update the counts in 28.8, tighten
the grammar tests in 28.7, and add the missing Nest controller unit test for query coercion. Test counts are
"today" observations recorded in the artifact; assertions that content may legitimately grow (grammar totals)
use `≥` / `not.toBeNull()`, not an exact 21 that Epic 35 would break.

### Challenge 3 — `verify-pipeline.ts` `runAll` rewrites the manifest

Running `npm run db:verify:pipeline` with no flag runs the checksum generator first (`runAll` includes
`--checksum`) and rewrites `content/seed/manifest.json`. **Solution:** run the DB check with the phase-3
flag (`npm run db:verify:pipeline:phase3 --workspace=@mandarin/backend`), which skips checksum generation.

### Doc Truth-Check

- [x] Endpoints match `ROUTE_PATTERNS` in `packages/shared-constants/src/index.js`: `ttsAudio` = `/v1/tts`
      (`:9`), `foundationsPinyinTones` = `/v1/foundations/data/pinyin-tones` (`:33`), `grammarPatterns` =
      `/v1/grammar/patterns` (`:64`) — all copied verbatim; no route is added or changed by this epic.
- [x] Names verified against the tree: `FoundationsService`, `FoundationsNestController`,
      `AudioService`, `AudioNestController`, `GrammarService`, `GrammarRepository`,
      `GrammarNestController`, `verify-pipeline.ts`, `verify-seed-counts.ts`, `representative-invariant.ts`,
      `build-word-entries.ts`, `build-word-character-junction.ts`, `validate-radical-content.ts`.
- [x] Data source: all runtime reads are Prisma/Postgres; `content/seed/phase2/*.json` is authoring source
      seeded by `prisma/seed.ts`; `verification-artifacts/` is gitignored.
- [x] Relative links resolve (checked with `npm run check:doc-links`).
- [x] `last-verified` / `Last Update` date matches the edit date (2026-12-14).

## Technical Implementation

### Shared conventions

- **Verification artifact (gitignored):** `verification-artifacts/epic-28-hsk-dataset.md` holds every
  recorded query, its output, the exit codes, the manifest diff and the deferral table. Every
  artifact-only AC below names this file; the story implementation doc restates the recorded result (the
  committed record).
- **Run DB checks against a seeded scratch/test database,** never dev/prod for mutating fixtures. Use the
  read-only queries for records; put mutations inside `BEGIN … ROLLBACK` or a scratch DB.
- **Gates per commit (Tier 1, `quality-gates-tier-1`):** `npm run format`, `npm run lint`,
  `npm run build`, `npm test`, and `npm run check:commit-message` (reads git history). No frontend/CSS file
  changes, so gate 3 (`lint:css`) has nothing new to lint but still runs in the full sweep.
  Targeted extras per story: `npm run typecheck --workspace=@mandarin/backend`; for script changes
  `npm run typecheck:scripts --workspace=@mandarin/backend`; for Prisma seed changes
  `npm run typecheck:prisma --workspace=@mandarin/backend`; DB tests
  `npm run test:integration --workspace=@mandarin/backend` (requires a seeded test DB, skips gracefully
  otherwise); docs `npm run check:doc-links`.
- **Tier 2 at epic close (`quality-gates-tier-2`):** `npm run test:full`, backend type-check, backend-audit
  and docs-audit skills, `check:doc-links`, `check:module-boundaries`, `check:page-inventory` (unchanged),
  `validate:radical-content`, `validate:grammar-content`, `check:solar-parity` (no gate row added).
  `check:system-map` is known-red/deferred (owner 2026-12-13) — emit and diff to confirm no drift from this
  epic, never accept status flips.

---

### Story 28.1 — HSK 1–2 Word Scope and the Coverage Floor

**Dependency:** none. **Blocked by:** none.

**Files to touch/create:**

- **Code/content/schema: none.** Artifact-only record.
- `verification-artifacts/epic-28-hsk-dataset.md` — **record** (gitignored): the set query, its result, the
  count pairs, the overlap query, the deferral row.
- `docs/issue-implementation/epic-28-hsk-dataset/story-28-1-hsk-1-2-word-scope.md` — **NEW** (committed
  record; written when the story is built): restates the queries/results and the D1 floor.

**AC → assertion / query:**

| AC                                                                                                                  | Assertion / query                                                                                                                                                                    | Where it lives                             | Kind                              |
| ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------ | --------------------------------- |
| Set by query over `WordHskLevel` (`hskLevel IN (1,2)`); query + row count recorded                                  | Q1 below (returns 497 L1 + 764 L2 = 1,261 junction rows; 1,244 distinct words) + Q2 (totals 10,943 / 11,042)                                                                         | artifact §28.1; restated in story impl doc | Artifact-only record              |
| Size stated as coverage floor **≥500** over the 1,261 junction rows; never exact target                             | D1 entry in BR README (`README.md`) + artifact pair line `syllabus 500 (2025 cumulative L2) vs corpus 1,261 junction rows / 1,244 distinct words`; wording audit of story + artifact | BR README (already recorded) + artifact    | Artifact-only record / doc review |
| No `Word` row deleted, re-tagged or merged; `Word` 10,943; `WordHskLevel` 11,042; `word-hsk-levels.json` diff empty | Q2 before/after + `git diff --exit-code -- content/seed/phase2/word-hsk-levels.json content/seed/phase2/words.json`                                                                  | artifact                                   | Artifact-only record (git diff)   |
| Overlap rule: a ranked word that is also HSK 1–2 keeps one `Word` row and one `WordHskLevel` row per level          | Q3 below → 200 ranked words, 200 in L1–2, 0 with duplicate `(wordId, hskLevel)` rows (the PK enforces this)                                                                          | artifact                                   | Artifact-only record              |
| Syllabus label and corpus figure recorded as a pair                                                                 | artifact pair line (same as row 2)                                                                                                                                                   | artifact + story impl doc                  | Artifact-only record              |
| 57-word shortfall restated as named-and-unfilled with receiver EXP-01                                               | deferral row in artifact (`57-distinct-word shortfall → EXP-01 — post-v1 content expansion`)                                                                                         | artifact                                   | Artifact-only record              |

**Queries (Postgres, seeded DB):**

```sql
-- Q1 — the HSK 1-2 set (denominator)
SELECT "hskLevel", COUNT(*)::int AS "junctionRows", COUNT(DISTINCT "wordId")::int AS "distinctWords"
FROM "WordHskLevel"
WHERE "hskLevel" IN (1, 2)
GROUP BY "hskLevel"
ORDER BY "hskLevel";
-- today: 1 | 497 | 497 ; 2 | 764 | 764  → 1,261 junction rows, 1,244 distinct words (17 words carry both L1 + L2)

SELECT COUNT(DISTINCT "wordId")::int AS "distinctL12Words"
FROM "WordHskLevel" WHERE "hskLevel" IN (1, 2);
-- today: 1244

-- Q2 — totals (no pruning)
SELECT (SELECT COUNT(*)::int FROM "Word") AS "words",
       (SELECT COUNT(*)::int FROM "WordHskLevel") AS "wordHskLevels";
-- today: 10943 | 11042

-- Q3 — overlap: ranked words are single Word rows and carry one WordHskLevel row per level
SELECT COUNT(*)::int AS "rankedWords",
       COUNT(*) FILTER (WHERE EXISTS (
         SELECT 1 FROM "WordHskLevel" whl WHERE whl."wordId" = w."id" AND whl."hskLevel" IN (1, 2)
       ))::int AS "rankedInL12",
       COUNT(*) FILTER (WHERE (
         SELECT COUNT(*) FROM "WordHskLevel" whl
         WHERE whl."wordId" = w."id" AND whl."hskLevel" IN (1, 2)
       ) > 1)::int AS "multipleL12Rows"
FROM "Word" w
WHERE w."casualSpokenRank" IS NOT NULL;
-- today: 200 | 200 | 17  (the 17 carry one row at L1 AND one at L2 — one row per level; no duplicate level rows)
```

> Note: the "one `WordHskLevel` row per level" half is structurally guaranteed by
> `@@id([wordId, hskLevel])`; the query's 17 is words with tags at both L1 and L2 (two rows, distinct
> levels), not duplicates. The assertion is: no ranked word has two `Word` rows (a `Word` row is unique by
> set), and no `(wordId, hskLevel)` pair repeats.

**Do NOT do:**

- Do not delete, merge, re-tag or prune any `Word` or `WordHskLevel` row (no pruning to make 500 exact).
- Do not edit `content/seed/phase2/word-hsk-levels.json` or `words.json`; no synthetic rows for the 57-word
  shortfall.
- Do not assert an exact `500` anywhere; the floor is `≥500`.
- Do not create a set table/materialised view for HSK 1–2.

**Commit boundary:** one commit — subject
`docs(story-28-1): record HSK 1-2 word scope and floor` (implementation doc only; artifact is gitignored).

---

### Story 28.2 — Word→Character Coverage as an Assertion

**Depends on:** 28.1 (the set and floor).

**Files to touch/create:**

- `apps/backend/scripts/verify/word-character-coverage.ts` — **NEW**: pure
  `checkHskWordCharacterCoverage(input)` helper + types (no I/O, mirroring
  `scripts/verify/representative-invariant.ts`). Header comment states the verdict:
  `Verdict: FAIL — verify-pipeline.ts Phase 3 exits non-zero on any violation (no promotion story needed).`
- `apps/backend/scripts/verify/verify-pipeline.ts` — **update**: add a Phase-3 block inside
  `runPhase3Checks(phase2Counts)` after the representative-rank check: fetch the small sets with Prisma,
  call `checkHskWordCharacterCoverage`, then `pass(3, "P3: HSK 1-2 word→character coverage", …)` or
  `fail(3, …)` (the existing `fail()` already produces exit code 1 via `totalFailed > 0`).
- `apps/backend/scripts/__tests__/word-character-coverage.test.ts` — **NEW**: unit fixture proving the check
  fires on a deliberately unlinked word and an unresolved glyph (plus a passing case and the ≥500 floor).
- `apps/backend/scripts/__tests__/fixtures/word-character-coverage.unlinked.json` — **NEW** (optional
  inline fixture; may be an inline literal in the test instead — keep the fixture data small and named in
  the test).
- **No DB/schema/content edits; no changes to `content/seed/phase2/*.json`; no change to
  `build-word-entries.ts` (its warning stays as-is and is not what the check reads).**
- Story implementation doc (committed record) + artifact §28.2 (recorded run + fixture output).

**Helper contract (design):**

```ts
export interface HskWordRow {
  wordId: string;
  hskLevel: number;
}
export interface WordRowLite {
  id: string;
  simplified: string | null;
}
export interface WordCharacterLite {
  wordId: string;
  characterId: string;
}
export interface CharacterGlyph {
  id: string;
  glyph: string;
}

export interface HskCoverageResult {
  hskJunctionRows: number; // 1,261 today
  hskDistinctWords: number; // 1,244 today
  coveredWords: number; // 1,244 today
  unlinkedWordIds: string[]; // words with zero WordCharacter rows (0 today)
  unresolvedWordIds: string[]; // words whose distinct simplified glyphs are not all covered by Character.glyph via WordCharacter (0 today)
  ok: boolean; // violations empty AND coveredWords >= 500 AND hskDistinctWords >= 500
  failures: string[];
}
export function checkHskWordCharacterCoverage(input: {
  hskWordLevels: HskWordRow[];
  words: WordRowLite[];
  wordCharacters: WordCharacterLite[];
  characters: CharacterGlyph[];
}): HskCoverageResult;
```

Rules: set = distinct `wordId` where `hskLevel ∈ {1,2}` (1,261 rows → 1,244 words, floor ≥500). A word is
**unlinked** if it has zero `WordCharacter` rows; **unresolved** if any distinct glyph of
`Word.simplified` has no matching `Character.glyph` among its `WordCharacter` rows (the DB-side equivalent
of the build-time warning at `build-word-entries.ts:272,377`); `coveredWords = hskDistinctWords − |unlinked
∪ unresolved|`. Coverage is per word, never per character.

**AC → assertion / query:**

| AC                                                                                                            | Assertion / query                                                                                                                                                                                                               | Where it lives                                                                              | Kind                                               |
| ------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| Reports two counts: HSK 1–2 words with zero `WordCharacter` rows and words whose constituents did not resolve | `checkHskWordCharacterCoverage` result (today 0 / 0; 1,244 covered) + Q1–Q3 below                                                                                                                                               | `verify-pipeline.ts` Phase 3 + artifact §28.2                                               | Automated check (DB) + artifact-only record of run |
| Lives in the verify path beside FK/pair/sequence checks; independent of the build-time warning                | `scripts/verify/verify-pipeline.ts` Phase 3 (`runPhase3Checks`), pure helper `scripts/verify/word-character-coverage.ts`; no import from `build-word-entries.ts`                                                                | code + artifact naming file/function                                                        | Automated test/code                                |
| Deliberately unlinked word in a fixture makes the check report it                                             | unit fixture: one covered word, one word with zero junction rows, one word with an unresolved glyph, one non-HSK word with no junction rows (must not be reported) → `ok=false`, `unlinkedWordIds=[…]`, `unresolvedWordIds=[…]` | `scripts/__tests__/word-character-coverage.test.ts` + artifact records the non-empty report | Automated fixture test                             |
| Artifact records junction seed count 21,715 and the coverage figure, measured                                 | Q1 `SELECT COUNT(*)::int FROM "WordCharacter"` (21,715) + Q2/Q3 + helper result (1,244/1,244)                                                                                                                                   | artifact §28.2                                                                              | Artifact-only record                               |
| Verdict stated explicitly (fail or report-only; report-only names promotion story)                            | header comment of `word-character-coverage.ts`: **fail**; artifact one line stating fail verdict; no report-only                                                                                                                | code + artifact                                                                             | Code comment + artifact record                     |
| Check alters no seeded row                                                                                    | check performs only `findMany`/`count`; artifact records `npx prisma db seed` re-run writing 0 rows (hash-gated delta)                                                                                                          | artifact                                                                                    | Artifact-only record                               |

**Queries (Postgres, seeded DB):**

```sql
-- Q1 — junction total
SELECT COUNT(*)::int AS "wordCharacterJunctionRows" FROM "WordCharacter";
-- today: 21715

-- Q2 — HSK 1-2 words with zero WordCharacter rows (unlinked)
SELECT DISTINCT whl."wordId"
FROM "WordHskLevel" whl
LEFT JOIN "WordCharacter" wc ON wc."wordId" = whl."wordId"
WHERE whl."hskLevel" IN (1, 2) AND wc."id" IS NULL
ORDER BY 1;
-- today: 0 rows

-- Q3 — HSK 1-2 words with an unresolved constituent glyph
SELECT DISTINCT w."id" AS "wordId", w."simplified"
FROM "Word" w
JOIN "WordHskLevel" whl ON whl."wordId" = w."id" AND whl."hskLevel" IN (1, 2)
WHERE EXISTS (
  SELECT 1
  FROM regexp_split_to_table(COALESCE(w."simplified", ''), '') AS g
  WHERE g <> ''
    AND NOT EXISTS (
      SELECT 1
      FROM "WordCharacter" wc
      JOIN "Character" c ON c."id" = wc."characterId"
      WHERE wc."wordId" = w."id" AND c."glyph" = g
    )
)
ORDER BY 1;
-- today: 0 rows
```

Run: `npm run db:verify:pipeline:phase3 --workspace=@mandarin/backend` (the `--phase3` flag avoids the
`runAll` checksum regeneration of `manifest.json`).

**Do NOT do:**

- Do not read the seed JSON as the authority (the check reads Postgres).
- Do not depend on, delete, or suppress the build-time warning in `build-word-entries.ts`.
- Do not alter any seeded row, or create a new table/column/view.
- Do not assert an exact 500; assert `coveredWords >= 500` plus `hskDistinctWords >= 500`.
- Do not add a gate-table row / solar command (this is an existing verify-path script, not a numbered gate).

**Commit boundary:** one commit — subject
`feat(story-28-2): add HSK 1-2 word-character coverage check`.

---

### Story 28.3 — Recognition-Character Scope: 371 or 599

**Dependency:** none. **Successor:** 28.4.

**Files to touch/create:**

- **Code/content/schema: none.** Artifact-only record.
- `verification-artifacts/epic-28-hsk-dataset.md` — record §28.3: per-level query + per-level split, the
  definition sentence, the `frequencyRank` derivation line, the 117-character deferral row.
- Story implementation doc — NEW (committed record).

**The one-sentence definition (quoted verbatim by 28.4):**

> "A recognition character at HSK 1–2 is a `CharacterHskLevel` row at level 1 or 2 (`Character.hskLevel`
> mirrors it); there is no recognition flag and none is added."

**AC → assertion / query:**

| AC                                                                                                  | Assertion / query                                                                                                                                         | Where it lives            | Kind                              |
| --------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- | --------------------------------- |
| L1–2 labelled count measured with per-level split (599 = 300 + 299; 2,971 overall)                  | Q1 below (returns 1:300, 2:299, 3:300, 4:301, 5:300, 6:300, 7:1171; total 2,971)                                                                          | artifact §28.3            | Artifact-only record              |
| Size stated as coverage floor **≥371** over the 599 labelled L1–2 characters; no recognition column | D2 in BR README + artifact line `syllabus 371 (2025 cumulative L2 recognition) vs corpus 599 labelled L1–2 (300 + 299)`; schema diff for this story empty | BR README + artifact      | Artifact-only record / doc review |
| No label removed/added — seven per-level counts identical before and after                          | Q1 run before and after the story (no write is issued)                                                                                                    | artifact (two Q1 outputs) | Artifact-only record              |
| "Recognition character" defined in one sentence, quoted by 28.4                                     | definition block above; 28.4 artifact quotes it verbatim                                                                                                  | artifact + impl docs      | Artifact-only record / doc review |
| 117-character shortfall to 3,088 restated with receiver EXP-01; `Character` count unchanged         | Q2 (`COUNT(*)` = 103,006) + deferral row `117-character shortfall → EXP-01 — post-v1 content expansion`                                                   | artifact                  | Artifact-only record              |
| `Character.frequencyRank` derivation noted (per-character word counts, not corpus frequency)        | one line citing `apps/backend/scripts/enrich/build-word-character-junction.ts:186-191`                                                                    | artifact                  | Artifact-only record              |

```sql
-- Q1 — per-level character labels
SELECT "hskLevel", COUNT(*)::int AS "labels"
FROM "CharacterHskLevel"
GROUP BY "hskLevel"
ORDER BY "hskLevel";
-- today: 1:300, 2:299, 3:300, 4:301, 5:300, 6:300, 7:1171  (total 2971; L1-2 = 599)

SELECT COUNT(*)::int AS "characterRows" FROM "Character";
-- today: 103006
```

**Do NOT do:**

- Do not add a recognition column/flag (or a `RecognitionCharacter` table).
- Do not prune the 228 extra real labels to make 371 exact; do not add synthetic characters for the 117 gap.
- Do not edit `character-hsk-levels.json` or `characters.json`.
- Do not conflate `frequencyRank` (word-count derived) with corpus text frequency.

**Commit boundary:** one commit — subject
`docs(story-28-3): record recognition character scope and floor`.

---

### Story 28.4 — The 100-Character Writing Subset and Its Cited Source

**Depends on:** 28.3 (its definition is quoted verbatim).

**Files to touch/create:**

- **Code/content/schema: none.** Artifact-only record. `content/seed/phase2/character-tags.json` is
  unchanged (its `derivedFrom` text is already the recorded source); `study-tags-seed.test.ts` is unchanged
  and stays green.
- `verification-artifacts/epic-28-hsk-dataset.md` — record §28.4: the source paragraph (matching
  `character-tags.json`'s `derivedFrom` word-for-word), the quoted 28.3 definition, the guard test result,
  the two epics-36 deferral rows, Q1/Q2 results.
- Story implementation doc — NEW (committed record).

**The recorded source (quoted, not paraphrased — from `character-tags.json`):**

> "DERIVED, not official: the 2025 syllabus publishes a characters (writing) list whose L1-2 total is 100,
> but its contents sit in an image-only PDF that was not transcribed. This set is the L1-2 characters
> ordered by frequencyRank (ascending, nulls last), first 100. Relabel it from the syllabus list when that
> list is transcribed (epic 36)."

**AC → assertion / query:**

| AC                                                                                                                                  | Assertion / query                                                                                                                                                                                             | Where it lives                                       | Kind                              |
| ----------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- | --------------------------------- |
| Artifact states the source: syllabus table, or "derived, not transcribed" with rule + receiving epic; wording matches `derivedFrom` | verbatim quote above; Q1 confirms 100 L1–2 flags                                                                                                                                                              | artifact §28.4                                       | Artifact-only record              |
| Count stays exactly 100, unique, all L1–2; guard test passes unchanged; seed writes 100 flags                                       | existing `tests/integration/study-tags-seed.test.ts:59-67` (`expect(flagged).toHaveLength(100)`, `Set.size === 100`, `every L1/L2`) + Q1/Q2; run via `npm run test:integration --workspace=@mandarin/backend` | existing automated test (unchanged) + artifact query | Automated test (existing)         |
| No character enters/leaves unless a transcription is produced                                                                       | `git diff --exit-code -- content/seed/phase2/character-tags.json` empty                                                                                                                                       | artifact                                             | Artifact-only record (git diff)   |
| Parent-set definition quoted from 28.3                                                                                              | verbatim quote of the 28.3 definition sentence                                                                                                                                                                | artifact                                             | Artifact-only record / doc review |
| Consumer named: epic 36 owns remaining 1,100 writing characters + relabel-from-syllabus; deferral table carries both rows           | deferral rows: (a) the syllabus writing-list transcription → Epic 36; (b) remaining 1,100 writing characters → Epic 36                                                                                        | artifact deferral table                              | Artifact-only record              |

```sql
-- Q1 — writing-subset flag count, uniqueness, L1-2 membership
SELECT COUNT(*)::int AS "flagged",
       COUNT(DISTINCT c."id")::int AS "distinctFlagged",
       COUNT(*) FILTER (WHERE COALESCE(chl."hskLevel", c."hskLevel") IN (1, 2))::int AS "flaggedL12"
FROM "Character" c
LEFT JOIN "CharacterHskLevel" chl ON chl."characterId" = c."id"
WHERE c."isHskHandwritingSubset" = true;
-- today: 100 | 100 | 100
```

**Do NOT do:**

- Do not edit `character-tags.json` (unless a transcription is produced; then ids + new source line in the
  same commit — none is produced here), or `study-tags-seed.test.ts`.
- Do not add/remove a flagged character to "fix" a count.
- Do not present the derived set as the official syllabus list, and do not paraphrase `derivedFrom`.
- Do not add a new column/table.

**Commit boundary:** one commit — subject
`docs(story-28-4): cite writing subset source and count`.

---

### Story 28.5 — Top 200 Casual Rank Without Gap or Duplicate

**Dependency:** none. **Successor:** 28.6.

**Files to touch/create:**

- **Code/content/schema: none.** Artifact-only record; `word-tags.json` unchanged; existing guard test
  `tests/integration/study-tags-seed.test.ts:79-87` stays green and is named as the file-level half.
- `verification-artifacts/epic-28-hsk-dataset.md` — record §28.5: Q1–Q3 results, the mutation fixture
  transcript, the derivation sentence, the overlap join, the guard-test name.
- Story implementation doc — NEW (committed record).

**AC → assertion / query:**

| AC                                                                                                   | Assertion / query                                                                                                                                                                                                                                                        | Where it lives                                 | Kind                                                  |
| ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------- | ----------------------------------------------------- |
| Seeded table has 200 non-null ranks, min 1, max 200, 200 distinct                                    | Q1 below (`200                                                                                                                                                                                                                                                           | 200                                            | 1                                                     | 200 | 200`) run against the seeded DB | artifact §28.5 | Artifact-only record |
| Source-file guard still green and named                                                              | `study-tags-seed.test.ts:79-87` ("ranks exactly the top 200 words by frequencyRank") — run and named beside Q1                                                                                                                                                           | existing automated test (unchanged) + artifact | Automated test (existing)                             |
| A null rank or duplicated rank makes the check report it — proven with fixture/mutated row           | mutation in `BEGIN … ROLLBACK`: `UPDATE "Word" SET "casualSpokenRank" = NULL WHERE "casualSpokenRank" = 200;` → Q1 shows `nonNull 199, maxRank 199`; second mutation `… = 199 WHERE "casualSpokenRank" = 200` → Q1 shows `distinctRanks 199`; outputs recorded; rollback | artifact §28.5                                 | Fixture / artifact-only record (rolled-back mutation) |
| Derivation restated: ranked by `frequencyRank`, not measured spoken frequency; epics 35 and 38 named | sentence matching `word-tags.json`'s `derivedFrom` ("DERIVED, not measured: casualSpokenRank is the frequencyRank ordering (top 200, non-null) … epics 35/38 consume them and may replace them with measured ranks")                                                     | artifact + impl doc                            | Artifact-only record                                  |
| No rank/value/word-id changes; `word-tags.json` diff empty; seed writes zero rows on re-run          | `git diff --exit-code -- content/seed/phase2/word-tags.json` + Q1; seed re-run writes 0 (artifact)                                                                                                                                                                       | artifact                                       | Artifact-only record                                  |
| Overlap with HSK 1–2 stated — ranked word keeps one `Word` row                                       | Q2 join → 200 ranked words, all 200 present in `WordHskLevel` L1–2, no duplicate `Word` rows                                                                                                                                                                             | artifact                                       | Artifact-only record                                  |

```sql
-- Q1 — the four rank invariants on the seeded table
SELECT COUNT(*)::int AS "rows",
       COUNT("casualSpokenRank")::int AS "nonNull",
       MIN("casualSpokenRank")::int AS "minRank",
       MAX("casualSpokenRank")::int AS "maxRank",
       COUNT(DISTINCT "casualSpokenRank")::int AS "distinctRanks"
FROM "Word";
-- today: 200 | 200 | 1 | 200 | 200

-- Q2 — overlap with HSK 1-2 (each ranked word is one Word row, present in L1-2)
SELECT COUNT(*)::int AS "rankedWords",
       COUNT(*) FILTER (WHERE EXISTS (
         SELECT 1 FROM "WordHskLevel" whl WHERE whl."wordId" = w."id" AND whl."hskLevel" IN (1, 2)
       ))::int AS "rankedInL12"
FROM "Word" w
WHERE w."casualSpokenRank" IS NOT NULL;
-- today: 200 | 200
```

**Do NOT do:**

- Do not `UPDATE` ranks directly as a fix (a fix is a file change + re-seed); do not edit `word-tags.json`.
- Do not call the rank a measured spoken frequency.
- Do not touch 28.6's audio reference or add any audio column.
- Do not assert anything against `word-tags.json` in place of the seeded-table query (both halves are
  recorded separately).

**Commit boundary:** one commit — subject
`docs(story-28-5): prove Top 200 casual rank invariants`.

---

### Story 28.6 — Audio Metadata for the Top 200

**Depends on:** 28.5 (defines the ranked set).

**Mechanism (decided — no runtime change, no column):**

- Name: **route-level resolved-reference assertion (artifact-only)** over the existing TTS capability.
- Existing capability (measured): `POST /v1/tts` — `ROUTE_PATTERNS.ttsAudio = "/v1/tts"`
  (`packages/shared-constants/src/index.js:9`); `AudioNestController.getTtsAudio`
  (`src/modules/audio/nest/audio-nest.controller.ts`, `@Controller("v1/tts")`, `@Post()`, `@HttpCode(200)`,
  `OptionalAuthGuard`); body `{ text?, voice? }`, `voice` defaults to `audioConfig.voiceDefault =
"cmn-CN-Wavenet-B"` (`src/modules/audio/config.ts`). `AudioService.getTtsUrl(text, voice)` rejects empty
  text, rejects `> audioConfig.maxWords` (15) whitespace words, and rejects non-Hanzi (`isHanziText`,
  `packages/shared-utils/src/pinyin/pinyinNormalization.ts:164`), then resolves to
  `computeTTSHash` → `tts/{hash}.mp3` → `AudioSynthesizer.synthesizeToPath` (GCS exists → re-sign, else
  synthesize → upload → sign). There is no per-word asset store and no `audioAssetUri` field.
- Assertion: for each of the 200 `Word` rows with `casualSpokenRank` 1..200 (Q1), assert the word's
  `simplified` satisfies the capability's own deterministic input gate (`isHanziText(simplified)` true;
  1..15 whitespace-separated words; non-empty) and record the resolved reference per row:
  `{ wordId, casualSpokenRank, text: simplified, method: "POST", route: "/v1/tts", voice: "cmn-CN-Wavenet-B" }`.
  Measured today: all 200 ranked words have non-empty `simplified`; all match `^[\u4e00-\u9fff]+$`; max 3
  glyphs; 1 whitespace token each → **200/200 resolve**, 0 failures. The artifact records the count, the
  table (or its 200 rows), and zero failures.
- Why no live HTTP loop: 200 calls would synthesize/upload up to 200 billable GCS/TTS assets and need live
  Google credentials; D4 chose "resolved reference", not a stored asset or a pipeline. Whether the architect
  wants a live-synthesis probe (real signed URLs for all 200) is recorded as an **open question for the
  architect** (likely Epic 38's pre-gen work); this story does not build it and does not invent a pipeline.
- Verdict for a word that does not resolve: the artifact records it as a failure (non-empty
  `unresolvedWords` list) — **report-only** in this story; the promotion story for a runtime/gate check is
  **Epic 38 — Fast Casual Loop** (pre-generated two-speed audio assets, recorded 2026-12-14).

**Files to touch/create:**

- **Code/content/schema: none.** Artifact-only record; schema diff for this story is empty.
- `verification-artifacts/epic-28-hsk-dataset.md` — record §28.6: Q1 output, the 200 resolved references
  (or summary + zero-failure list), the grep result, the D4 line, the withdrawal note, the open question.
- Story implementation doc — NEW (committed record).

**AC → assertion / query:**

| AC                                                                                                                                                                                                         | Assertion / query                                                                                                                                                                           | Where it lives       | Kind                                 |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------- | ------------------------------------ |
| Audio half implemented as resolved reference: each of 200 `casualSpokenRank` words resolves through existing TTS capability; route verbatim `ttsAudio` `/v1/tts`; no `audioAssetUri` column added/asserted | Q1 (200 rows) + the per-row resolved-reference table (route `/v1/tts`, `POST`, body `{ text: simplified }`); schema diff empty                                                              | artifact §28.6       | Artifact-only record                 |
| Resolution asserted in artifact, not assumed — mechanism, output, number covered                                                                                                                           | artifact names the mechanism (`route-level resolved-reference assertion`), prints `200/200 resolved, 0 failures` and the 200 rows                                                           | artifact §28.6       | Artifact-only record                 |
| If mechanism genuinely unknown, record as architect question — no invented pipeline                                                                                                                        | mechanism is known from existing code (`AudioService.getTtsUrl` validation + `ttsAudio` route); the **only** open question is whether a live-synthesis probe is wanted (architect, Epic 38) | artifact + this spec | Artifact-only record / open question |
| A word whose audio does not resolve makes a check fail or report; report-only names promotion story                                                                                                        | artifact lists any non-resolving word (`!isHanziText` / empty / >15 tokens) as `unresolvedWords`; verdict report-only, promotion story **Epic 38**                                          | artifact §28.6       | Artifact-only record                 |
| `audio_asset_uri` spelling recorded as withdrawn (no rename); grep `apps/`, `content/`, `packages/` returns no match; `docs/` excluded                                                                     | grep command + empty result recorded (measured today: 0 matches in `apps/`, `content/`, `packages/`); note `docs/` holds the withdrawal record                                              | artifact §28.6       | Artifact-only record (grep)          |

```sql
-- Q1 — the 200 ranked words and their TTS text
SELECT "id", "simplified", "casualSpokenRank"
FROM "Word"
WHERE "casualSpokenRank" IS NOT NULL
ORDER BY "casualSpokenRank" ASC;
-- today: 200 rows; all "simplified" non-empty, all Hanzi (isHanziText true), 1..15 whitespace words
```

```bash
# withdrawal-spelling check (0 matches expected)
rg -n "audioAssetUri|audio_asset_uri" apps content packages
```

**Do NOT do:**

- Do not add an `audioAssetUri` / `audio_asset_uri` column, seed key or code reference; do not rename the
  withdrawn spelling (record it as withdrawn).
- Do not build a two-speed (native + learner) asset pipeline or an asset store/table (deferred to Epic 38).
- Do not write a live 200-call TTS loop, a new endpoint, or change `modules/audio` / `AudioService`.
- Do not grep `docs/` as part of the absence assertion.

**Commit boundary:** one commit — subject
`docs(story-28-6): record Top 200 resolved TTS audio reference`.

---

### Story 28.7 — Grammar Tagged HSK 1–2 and Queryable by Level

**Dependency:** none. **Consumer:** 28.10 (asserts the 16 L1–2 rows).

**Files to touch/create:**

- `apps/backend/prisma/seed.ts` — **update**: in the post-seed grammar verification block
  (`seed.ts:635-676`), add `nullHskLevelCount` to the SQL aggregate
  (`(SELECT COUNT(*) FROM "GrammarPattern" WHERE "hskLevel" IS NULL) AS "nullHskLevelCount"`); log
  `✅ Grammar hskLevel coverage OK: 0 null levels` and **throw** an `Error` when it is `> 0` (seed-time
  assertion); update the header comment that lists post-seed verifications.
- `apps/backend/tests/integration/grammar-seed.test.ts` — **update**: tighten the "all 21 seeded patterns"
  test to require every `hskLevel` non-null and in 1–6 (currently allows `null`); add a test asserting
  `prisma.grammarPattern.count({ where: { hskLevel: null } }) === 0` and the per-level split equals
  `{ 1: 8, 2: 8, 3: 2, 4: 3 }` (or `>=` guard for growth? — split exact today; keep total `>= 21` as the
  existing test does; the zero-null assertion is the invariant that must hold as Epic 35 grows).
- `apps/backend/tests/integration/grammar-api.test.ts` — **update**: add a `hskLevel: 2` filter test
  (returns only L2 rows) beside the existing `hskLevel: 1` test; strengthen both to assert
  `items.length === total` and `total === prisma.grammarPattern.count({ where: { hskLevel: level } })`
  (today 8 each) rather than a brittle `21`; add an unfiltered-list check that the payload still has the
  same 21 items in phase/sortOrder order and the same summary shape (today's before/after comparison is
  recorded in the artifact).
- `apps/backend/src/modules/grammar/nest/__tests__/grammar-nest.controller.test.ts` — **NEW**: unit test of
  `GrammarNestController.list` with a mocked `GrammarService`: `{ hskLevel: "1" }` coerces to numeric `1`
  and delegates; `{ hskLevel: "2" }` → `2`; `search` trim and `phase/page/pageSize` coercion still work.
- **No change** to `scripts/validate-grammar-content.ts` (its `isValidHskLevel` intentionally allows `null`
  and `scripts/__tests__/validate-grammar-content.test.ts` pins that); no change to
  `content/seed/phase2/grammar-patterns.json`; no change to `GrammarRepository.ts` / `GrammarService.ts` /
  `grammar-nest.controller.ts` (the filter already exists).
- Story implementation doc + artifact §28.7 (recorded unfiltered before/after, filter test outputs, the
  `70`-unsourced note, the D3/epic-35 line).

**AC → assertion / query:**

| AC                                                                                                                                                                 | Assertion / query                                                                                                                                                                                                | Where it lives                                                                                                                               | Kind                                               |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| Every `GrammarPattern` row carries a non-null `hskLevel`, asserted at seed time (zero null; split 8/8/2/3)                                                         | seed.ts post-seed aggregate `nullHskLevelCount = 0` (throws if > 0) + Q1 below + `grammar-seed.test.ts` zero-null assertion                                                                                      | `prisma/seed.ts` + `tests/integration/grammar-seed.test.ts` + artifact                                                                       | Automated (seed-time assertion + integration test) |
| HSK 1–2 subset queryable by level through existing endpoint (`GET /v1/grammar/patterns` — route key `grammarPatterns`): `hskLevel=1` only L1, `hskLevel=2` only L2 | `GET /v1/grammar/patterns?hskLevel=1` → 8, every `hskLevel === 1`; `?hskLevel=2` → 8, every `hskLevel === 2` (today); repository/service integration test + controller unit test (coercion)                      | `tests/integration/grammar-api.test.ts` + `src/modules/grammar/nest/__tests__/grammar-nest.controller.test.ts` + artifact records assertions | Automated tests                                    |
| Unfiltered listing unchanged (21, same order, same payload shape)                                                                                                  | `GET /v1/grammar/patterns?page=1&pageSize=100` before/after comparison recorded; order = phase asc, sortOrder asc; summary shape `{id,name,structure,phase,hskLevel,sortOrder,exampleCount,previewExample}`      | artifact §28.7                                                                                                                               | Artifact-only record (before/after)                |
| 148 question closed by D3; AC4 re-bound to 21 rows; 148 `deferred` to Epic 35; no pattern authored                                                                 | BR README D3 entry + `docs/planning/epics/epic-35.md` (dated measured-premise block + `## Incoming from Epic 28`, present 2026-12-14); `git diff --exit-code -- content/seed/phase2/grammar-patterns.json` empty | artifact + doc review                                                                                                                        | Artifact-only record / doc review                  |
| `70` recorded as unsourced; no test/label/doc uses it as a baseline                                                                                                | grep for grammar `70` shows only the withdrawal record; artifact note                                                                                                                                            | artifact                                                                                                                                     | Artifact-only record                               |
| Epic 35 AC4 corrected by the dated measured-premise block (not by editing this story)                                                                              | `docs/planning/epics/epic-35.md` block dated 2026-12-14 with evidence path `content/seed/phase2/grammar-patterns.json` (already present)                                                                         | doc review                                                                                                                                   | Artifact-only record / doc review                  |

```sql
-- Q1 — grammar level coverage
SELECT "hskLevel", COUNT(*)::int AS "patterns"
FROM "GrammarPattern"
GROUP BY "hskLevel"
ORDER BY "hskLevel" NULLS FIRST;
-- today: 1:8, 2:8, 3:2, 4:3  → 21 total, 0 null, L1-2 = 16
```

**Do NOT do:**

- Do not author any grammar pattern or edit `grammar-patterns.json`; do not re-base `70` or author toward
  `148` (deferred to Epic 35 — HSK 1–2 grammar authoring, recorded 2026-12-14).
- Do not add a new endpoint, change the response shape, add a `GrammarPatternHskLevel` junction, or change
  the existing `hskLevel` filter code.
- Do not change `scripts/validate-grammar-content.ts` or its unit test (null-allowed is its authoring rule).
- Do not hard-code assertions that Epic 35's new patterns would legitimately break (`total === 21`); the
  invariant is zero nulls + filter correctness; the 21 and 8/8/2/3 are recorded artifact figures.

**Commit boundary:** one commit — subject
`feat(story-28-7): assert grammar hskLevel and level filter`.

---

### Story 28.8 — Pinyin Phoneme Layer: 21 + 38 = 59 with Syllable Parity

**Dependency:** none. **Consumer:** 28.10 (asserts 59 / 21 / 38 and manifest agreement).

**Files to touch/create:**

- `content/seed/phase2/pinyin-phonemes.json` — **update**: add the **nine** rows below (50 → 59: 21
  initials + 38 finals); keep the existing 50 rows unchanged; no row deleted.
- `content/pinyin/pinyin.json` — **update**: add the same nine rows to the authoring source (the file
  `apps/backend/scripts/enrich/build-reference-tables.ts` reads to regenerate
  `phase2/pinyin-phonemes.json`; without this a regeneration would drop the nine).
- `content/seed/manifest.json` — **update**: `phase2["pinyin-phonemes.json"]` becomes
  `{ "entries": 59, "sha256": "<new sha256 of the edited file>" }` (`pinyin-syllables.json` stays 2,045).
  Compute the hash over the exact committed bytes (or run `npm run db:checksum` and restore the
  object-rooted entries — see Challenge 1).
- `apps/backend/prisma/schema.prisma` — **comment only**: `PinyinPhoneme` header comment
  (`:151-152`) `50 rows / Initials: 18, Finals: 32` → `59 rows / Initials: 21, Finals: 38`. No DDL change,
  no migration; run `npx prisma validate` (and no `migrate dev`).
- `apps/backend/prisma/seed.ts` — **comment only**: step-4 header comments (`:16`, `:288`) 50 / 18+32 →
  59 / 21+38.
- `apps/backend/tests/integration/foundations-service.test.ts` — **update**: `pool.initials.length` 18 → 21,
  `pool.finals.length` 32 → 38 (comment `:30` too); assert the nine new pinyin values are present in the
  payload (`initials`: `c`, `s`, `z`; `finals`: `er`, `üan`, `ün`, `ueng`, `ê`, `-i`).
- `apps/backend/tests/integration/pinyin-phonemes-seed.test.ts` — **NEW** (file-only guard, reads
  `content/seed/phase2/pinyin-phonemes.json`; mirrors `study-tags-seed.test.ts`): asserts total 59, by type
  21 / 38, `io` absent, the nine additions present with the required field set and no empty required
  field, every `id` unique and the file grouped initials-then-finals by id.
- `docs/guides/data/seed-pipeline.md` — **update**: step table row 4 `PinyinPhoneme` 50 → 59; verification
  table `PinyinPhoneme` 50 → 59 (and the later runbook note for `db:verify:counts` in 28.10).
- Story implementation doc + artifact §28.8 (counts by type seed vs DB, `io` check, shape assertion output,
  syllable parity query + result, endpoint payload summary, manifest entry).

**No change to `FoundationsService` / endpoint payload:** `FoundationsService.getPinyinTonesPool`
(`apps/backend/src/modules/foundations/services/FoundationsService.ts:51-114`) reads
`prisma.pinyinPhoneme.findMany()` and filters `phonemeType === "initial" | "final"` — no hard-coded count
and no field assumptions beyond `pinyin`, `ipa`, `pronunciationGuide`/`description`, `type`. It serves
`GET /v1/foundations/data/pinyin-tones` (route key `foundationsPinyinTones`,
`packages/shared-constants/src/index.js:33`). The nine rows flow into the payload automatically; the only
hard-coded counts are in the test above. `applyStudyTags` / `syncTable` need no change
(`pinyinPhonemeCfg` already hash-includes all fields).

**The nine new phoneme rows:**

Field set measured from existing rows:

- **Existing initials** carry 12 keys: `id`, `pinyin`, `ipa`, `description`, `mouthPosition`, `category`,
  `voiced`, `aspirated`, `type`, `pronunciationGuide`, `commonIssues`, `phonemeType` (no `toneVariants`).
- **Existing finals** carry 7 keys: `id`, `pinyin`, `type`, `category`, `toneVariants`,
  `pronunciationGuide`, `phonemeType` (no `ipa`, `description`, `mouthPosition`, `voiced`, `aspirated`,
  `commonIssues`).

Design: every new row carries the **12 AC-named keys**; the six finals additionally carry `toneVariants`
(like every existing final). `commonIssues` is present on all nine as a string (may be `""`, but a short
note is supplied where the contrast matters). Required non-empty keys (asserted by the shape guard):
`id`, `pinyin`, `phonemeType`, `type`, `category`, `pronunciationGuide`, `description`;
for initials also `ipa`, `mouthPosition`, and boolean `voiced`/`aspirated`; for finals also a
`toneVariants` object with all five keys `tone1..tone4,tone0`. For finals the consonant-only keys are
written as `null` (`mouthPosition`, `voiced`, `aspirated`) — schema-nullable, matching the existing finals
which omit them. Never write `toneVariants: null` on an initials row (Prisma `Json?` rejects plain `null`;
existing initials omit the key).

| id             | pinyin | phonemeType | type      | category                | ipa     | mouthPosition | voiced  | aspirated | commonIssues (suggested)                           |
| -------------- | ------ | ----------- | --------- | ----------------------- | ------- | ------------- | ------- | --------- | -------------------------------------------------- |
| `init_c`       | `c`    | `initial`   | `initial` | `affricate_aspirated`   | `/tsʰ/` | `alveolar`    | `false` | `true`    | `aspirated — strong puff of air, unlike z`         |
| `init_s`       | `s`    | `initial`   | `initial` | `fricative`             | `/s/`   | `alveolar`    | `false` | `false`   | `""`                                               |
| `init_z`       | `z`    | `initial`   | `initial` | `affricate_unaspirated` | `/ts/`  | `alveolar`    | `false` | `false`   | `unaspirated — no puff of air, unlike c`           |
| `fin_er`       | `er`   | `final`     | `simple`  | `simple_final`          | `/ɚ/`   | `null`        | `null`  | `null`    | `""`                                               |
| `fin_van`      | `üan`  | `final`     | `nasal`   | `nasal_final`           | `/yɛn/` | `null`        | `null`  | `null`    | `""`                                               |
| `fin_vn`       | `ün`   | `final`     | `nasal`   | `nasal_final`           | `/yn/`  | `null`        | `null`  | `null`    | `""`                                               |
| `fin_ueng`     | `ueng` | `final`     | `nasal`   | `nasal_final`           | `/uəŋ/` | `null`        | `null`  | `null`    | `""`                                               |
| `fin_ecirc`    | `ê`    | `final`     | `simple`  | `simple_final`          | `/ɛ/`   | `null`        | `null`  | `null`    | `""`                                               |
| `fin_apical_i` | `-i`   | `final`     | `simple`  | `simple_final`          | `/ɹ̩/`   | `null`        | `null`  | `null`    | `syllabic apical vowel in zi/ci/si/zhi/chi/shi/ri` |

Suggested `description` / `pronunciationGuide` values (existing style, `**…**` emphasis):
`c` — "aspirated ts, like 'ca**ts**'" / "c — aspirated ts, like 'ca**ts**'";
`s` — "like '**s**un'" / "s — like '**s**un'";
`z` — "unaspirated ts, like 'ca**ts**'" / "z — unaspirated ts, like 'ca**ts**'";
`er` — "retroflex vowel, like '**ar**' in 'c**ar**'" / "er — retroflex '**ar**' (no initial)";
`üan` — "ü + an (written yuan- with no initial)" / "üan — like 'y**oo**-**en**'";
`ün` — "ü + n (written yun- with no initial)" / "ün — like French 'u' + 'n'";
`ueng` — "u + eng (written weng as a whole syllable)" / "ueng — like 'w**oo**ng'";
`ê` — "open e as in 'eh'" / "ê — like '**e**h'";
`-i` — "syllabic apical vowel after z/c/s/zh/ch/sh/r" / "-i — like 'z**i**' in '**zi**' (no ee)".

Suggested `toneVariants` for the six finals (same `tone1..tone4,tone0` shape as existing finals):
`er` → `ēr, ér, ěr, èr, er`; `üan` → `yuān, yuán, yuǎn, yuàn, yuan`;
`ün` → `yūn, yún, yǔn, yùn, yun`; `ueng` → `wēng, wéng, wěng, wèng, weng`;
`ê` → `ê̄, ế, ể, ề, ê`; `-i` → `zī, zí, zǐ, zì, zi` (the example syllable, matching existing finals'
convention).

**Key/ordering conventions:** ids are `init_<ascii>` / `fin_<ascii>` — the existing finals use `fin_v` for
`ü` and `fin_ve` for `üe`, so `üan`/`ün` become `fin_van`/`fin_vn`; non-ASCII pinyin lives in `pinyin`,
never in `id`. Ordering: the file is grouped **all initials first, then all finals**, each group sorted by
`id` ascending (measured). Insert: `init_c` after `init_b`, `init_s` after `init_r`, `init_z` after
`init_x`; finals `fin_apical_i` after `fin_ao`, `fin_ecirc` after `fin_e` (before `fin_ei`), `fin_er` after
`fin_eng`, `fin_van` after `fin_v`, `fin_vn` after `fin_ve`, `fin_ueng` after `fin_uang`. `@@unique
([phonemeType, pinyin])` is respected: `"-i"` is distinct from `fin_i`'s `"i"`; all nine pinyin values are
absent today.

**AC → assertion / query:**

| AC                                                                                                                                                                  | Assertion / query                                                                                                                                                                                           | Where it lives                                              | Kind                                                            |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- | --------------------------------------------------------------- |
| Nine rows added (initials c, s, z; finals er, üan, ün, ueng, ê, apical-i); totals 21 / 38 / 59                                                                      | file guard (counts by `phonemeType` over `pinyin-phonemes.json`) + Q1 DB query (`SELECT "phonemeType", COUNT(*) … GROUP BY 1` → initial 21, final 38)                                                       | `tests/integration/pinyin-phonemes-seed.test.ts` + artifact | Automated fixture test (file) + DB artifact query               |
| `io` remains absent; no phoneme row deleted (50 → 59)                                                                                                               | file guard asserts no `pinyin === "io"` row; Q2 `SELECT COUNT(*) FROM "PinyinPhoneme" WHERE "pinyin" = 'io'` → 0 before/after; Q3 total 59                                                                  | guard + artifact                                            | Automated fixture test + artifact query                         |
| Each new row carries the same field set; no row with an empty required field                                                                                        | file guard over the nine rows: the 12 named keys present (finals + `toneVariants`), required keys non-empty, ids unique                                                                                     | `tests/integration/pinyin-phonemes-seed.test.ts`            | Automated fixture test                                          |
| Syllable consequence measured, not regenerated: query shows required syllable rows, result and before/after `PinyinSyllable` count (2,045); no syllable row rebuilt | Q4 parity query below + Q5 `COUNT(*)` = 2,045 before/after; no generator run; `git diff --exit-code -- content/seed/phase2/pinyin-syllables.json` empty                                                     | artifact §28.8                                              | Artifact-only record                                            |
| `content/seed/manifest.json` records 59 phonemes and the syllable count; both agree with seeded tables                                                              | manifest entry `phase2["pinyin-phonemes.json"].entries === 59` (sha256 = new hash), `phase2["pinyin-syllables.json"].entries === 2045`; Q3/Q5 agree; record `npm run db:checksum` run caveat                | manifest edit + artifact                                    | Artifact-only record (manifest edit is committed in this story) |
| Foundations pool endpoint still returns a complete payload — no consumer assumes 50                                                                                 | `tests/integration/foundations-service.test.ts` updated to 21/38 + nine presence checks; `GET /v1/foundations/data/pinyin-tones` response recorded (initials length 21, finals length 38, combinations > 0) | updated automated integration test + artifact               | Automated test + artifact record                                |

```sql
-- Q1 — counts by type (file and DB must both read 21 initials / 38 finals)
SELECT "phonemeType", COUNT(*)::int AS "rows"
FROM "PinyinPhoneme" GROUP BY "phonemeType" ORDER BY "phonemeType";
-- after 28.8: final | 38 ; initial | 21

-- Q2 — io absent from PinyinPhoneme
SELECT COUNT(*)::int AS "ioPhonemeRows" FROM "PinyinPhoneme" WHERE "pinyin" = 'io';
-- before and after: 0 (note: PinyinSyllable has 5 final='io' rows — untouched, not this query's table)

-- Q3 — total
SELECT COUNT(*)::int AS "phonemes" FROM "PinyinPhoneme";
-- before: 50 ; after: 59

-- Q4 — syllable parity for the nine phonemes (measured only; no regeneration)
SELECT 'initial' AS "kind", p."pinyin", COUNT(s."id")::int AS "syllables"
FROM "PinyinPhoneme" p
LEFT JOIN "PinyinSyllable" s ON s."initial" = p."pinyin"
WHERE p."phonemeType" = 'initial' AND p."pinyin" IN ('c', 's', 'z')
GROUP BY p."pinyin"
UNION ALL
SELECT 'final', p."pinyin", COUNT(s."id")::int
FROM "PinyinPhoneme" p
LEFT JOIN "PinyinSyllable" s ON s."final" = p."pinyin"
WHERE p."phonemeType" = 'final' AND p."pinyin" IN ('er', 'üan', 'ün', 'ueng', 'ê', '-i')
GROUP BY p."pinyin"
ORDER BY 1, 2;
-- measured 2026-12-14: initial c 85, s 85, z 85; final er 5, üan 5, ün 5, ueng 0, ê 0, -i 0

-- Q5 — syllable total unchanged
SELECT COUNT(*)::int AS "syllables" FROM "PinyinSyllable";
-- before and after: 2045
```

**Do NOT do:**

- Do not delete or swap any phoneme row; do not add an `io` phoneme row.
- Do not regenerate `PinyinSyllable` or edit `content/seed/phase2/pinyin-syllables.json`; do not delete the
  5 `io` syllable rows (they are syllables, untouched).
- Do not change `FoundationsService`, `FoundationsNestController`, the route, or the response payload shape.
- Do not omit the authoring-source update (`content/pinyin/pinyin.json`).
- Do not touch the other 50 phoneme rows (hashes stay unchanged → seed writes only the 9 inserts).
- Do not add a migration (the schema comment is comment-only).

**Commit boundary:** one commit — subject
`feat(story-28-8): add nine pinyin phonemes to reach 59`.

---

### Story 28.9 — Character Frequency Index, Core-300 Query, Radical Path

**Dependency:** none. **This is the epic's only migration.**

**Files to touch/create:**

- `apps/backend/prisma/schema.prisma` — **update**: (a) add `@@index([frequencyRank])` to `Character`'s
  index block (after `@@index([hskLevel])` at `:268`, before `@@index([isHskHandwritingSubset])` at
  `:270`; the added index is at `:269`); (b) add
  the derivation comment on `frequencyRank` (`:235`):
  `// e.g. 22 — derived rank over per-character word counts (build-word-character-junction.ts:186-191), not corpus frequency`.
  Nothing else changes — no column, constraint or model.
- `apps/backend/prisma/migrations/20261214120000_add_character_frequency_rank_index/migration.sql` — **NEW**
  (hand-written; timestamp `YYYYMMDDHHMMSS_<snake_desc>` like `20261213234000_add_study_tags`):

```sql
-- Reviewed migration (Epic 28 / Story 28.9): the Character frequencyRank index.
-- Additive only: one index, no column, no constraint, no row rewrite.
-- Hand-written for the same reason as the Epic 27 migrations: `prisma migrate dev`
-- refuses to run on this repository (an already-applied migration was edited afterwards).
CREATE INDEX "Character_frequencyRank_idx" ON "Character"("frequencyRank");

-- Hand-written reversal (Prisma migrations are forward-only; prove it on a scratch DB):
--   DROP INDEX "Character_frequencyRank_idx";
```

- `apps/backend/tests/integration/character-frequency-index.test.ts` — **NEW** (DB-backed, skips without a
  DB): asserts the index `Character_frequencyRank_idx` exists on `"Character"("frequencyRank")` via
  `pg_indexes`, and the Core-300 query returns 300 rows with non-null, ascending `frequencyRank`
  (today 1..300 of 2,971 non-null ranks). (Satisfies testing-standards "a schema change gets a test of the
  new shape".)
- **No Core-300 table/model; no radical content; no change to `scripts/validate-radical-content.ts`** (the
  rule is unchanged, so no script diff is expected in this commit).
- Story implementation doc + artifact §28.9 (migration SQL + duration, `pg_indexes` output, Core-300 query
  - 300 rows + `EXPLAIN` plan verdict, radical rule quote, deferral row).

**Required Prisma steps (per `.github/instructions/prisma-schema-changes.instructions.md` + repo
precedent):**

1. Edit `schema.prisma` (index + comment).
2. `cd apps/backend && npx prisma generate` — **required** after a schema edit even though an index does
   not change client types (the instruction says never skip it). No migration is generated by `generate`.
3. Create the migration folder/sql **by hand** (above) — `prisma migrate dev` refuses on this repo (the
   Epic 27 migrations state this in their headers). Never run `prisma db push`; never edit an already-applied
   migration; verify the new folder appears under `apps/backend/prisma/migrations/`.
4. Apply on a seeded scratch/dev database: `npx prisma migrate deploy` (or `migrate dev` if it runs);
   verify with `npx prisma migrate status`; **time the migration** on the seeded 103,006-row `Character`
   table and record the duration (AC6); record `EXPLAIN (ANALYZE, BUFFERS)` of the Core-300 query showing
   `Index Scan using "Character_frequencyRank_idx"` (planner verdict, AC2).
5. Run `npx prisma validate`, `npm run typecheck --workspace=@mandarin/backend`,
   `npm run typecheck:prisma --workspace=@mandarin/backend` (seed.ts/sync-helpers are outside the root
   typecheck), `npm run test:integration --workspace=@mandarin/backend` (the new index test), and the Tier 1
   gates.
6. Rollback recorded: the reversal `DROP INDEX` is in the migration comment; optionally prove it on a
   scratch DB before merge (Epic 27 carried the same unexecuted-reversal note).

**Core-300 query (artifact-only — no table, no materialised view):**

```sql
SELECT "id", "glyph", "frequencyRank"
FROM "Character"
WHERE "frequencyRank" IS NOT NULL
ORDER BY "frequencyRank" ASC
LIMIT 300;

-- planner verdict (record the output)
EXPLAIN (ANALYZE, BUFFERS)
SELECT "id", "glyph", "frequencyRank"
FROM "Character"
WHERE "frequencyRank" IS NOT NULL
ORDER BY "frequencyRank" ASC
LIMIT 300;

-- index existence check
SELECT indexname, indexdef
FROM pg_indexes
WHERE schemaname = 'public' AND tablename = 'Character'
  AND indexname = 'Character_frequencyRank_idx';
```

Measured today: 2,971 non-null `frequencyRank` values, ranks 1..2,971, exactly 300 rows at rank ≤ 300 (top 3
= 不, 人, 子), so the Core-300 query returns exactly 300 rows today.

**AC → assertion / query:**

| AC                                                                                                                                                                          | Assertion / query                                                                                                                                                                                                                                        | Where it lives                                             | Kind                                    |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- | --------------------------------------- |
| Migration adds `@@index([frequencyRank])` to `Character` and nothing else; diff names exactly one index; reversal recorded                                                  | `git diff` of `schema.prisma` + the new `migration.sql` (one `CREATE INDEX`, comments only); reversal comment in migration; `pg_indexes` query                                                                                                           | migration + `character-frequency-index.test.ts` + artifact | Automated test (index shape) + artifact |
| Core-300 query text, 300 rows and planner's verdict recorded; no Core-300 table/model                                                                                       | the two SQL queries above; `schema.prisma` gains no model                                                                                                                                                                                                | artifact §28.9                                             | Artifact-only record                    |
| `Character.frequencyRank` derivation stated next to the index as per-character word counts, citing `build-word-character-junction.ts:186-191`                               | schema comment on `frequencyRank` (`:235`) + artifact sentence                                                                                                                                                                                           | `schema.prisma` comment + artifact                         | Code comment + artifact record          |
| Radical validation rule stated as it is (one rule: absence of `hskCharacters`); 20-record set recorded; 50/100 marked authored beyond epic; 80 records `deferred` to EXP-01 | quote `scripts/validate-radical-content.ts:11-23` ("flags an entry containing an `hskCharacters` key"); `content/radicals/radicals.json` 20 rows; deferral row `radicals 21-100 (80 records) → EXP-01 — post-v1 content expansion (recorded 2026-12-14)` | artifact §28.9                                             | Artifact-only record                    |
| If the radical rule changes, it changes in the script in the same commit — no doc-only redefinition                                                                         | rule is **not** changed; no diff to `scripts/validate-radical-content.ts`                                                                                                                                                                                | commit diff check                                          | Commit check                            |
| Migration duration on the seeded 103,006-row table recorded                                                                                                                 | timing line from step 4 (`CREATE INDEX` on `Character` — measured ms)                                                                                                                                                                                    | artifact §28.9                                             | Artifact-only record                    |

**Do NOT do:**

- Do not add any column, constraint, trigger, unique index, composite index or data rewrite; do not add a
  `CoreCharacter` table, a materialised view or a second source for Core-300.
- Do not author any radical record, edit `content/radicals/radicals.json` / `phase2/radicals.json`, or
  change the validation rule / `scripts/validate-radical-content.ts`.
- Do not use `prisma db push`; do not edit an applied migration; do not hand-edit migration SQL after it is
  applied.
- Do not run `prisma migrate dev` if it refuses — follow the hand-written precedent.
- Do not skip `npx prisma generate` even though the client types do not change.

**Commit boundary:** one commit — subject
`feat(story-28-9): add Character frequencyRank index migration`.

---

### Story 28.10 — The Seed-Count Gate: Five Counts and a Negative Test

**Dependency:** 28.1–28.9 (asserts their outputs; last story).

**Current script structure (measured):** `apps/backend/scripts/verify/verify-seed-counts.ts` — `expected`
literal map of **26** unfiltered table totals (`:14-41`, including `PinyinPhoneme: 50`), `counts` object of
Prisma counts (`:43-70`), comparison loop printing ✅/❌ (`:72-83`), `main()` (`:7`), `prisma.$disconnect()`
and `main().catch(… process.exit(1))`. It **never sets a non-zero exit code when a count mismatches**, has
**no npm script**, reads **no manifest**, and asserts **none of the five dataset counts**. `npm test`
does not run it (it is a tsx script).

**Files to touch/create:**

- `apps/backend/scripts/verify/verify-seed-counts.ts` — **update**:
  1. **Update one literal:** `PinyinPhoneme: 50` → `59` (the one of the 26 that 28.8 moves). The other 25
     keep their literals; no unrelated total is re-baselined.
  2. **Refactor to a pure evaluator + CLI** (mirroring `scripts/validate-grammar-content.ts`): export
     `EXPECTED_TABLE_COUNTS` (26 entries), `EXPECTED_DATASET_COUNTS`, `evaluateSeedCounts(actual, manifest)`
     returning `{ ok, lines, failures }` — pure, no Prisma; CLI guarded by `isMain` so tests import it
     without side effects.
  3. **Add the five dataset assertions** (below) — five named lines, additive to the 26.
  4. **Manifest agreement:** read `content/seed/manifest.json` (resolve from `import.meta.url`:
     `../../../../content/seed/manifest.json` from `scripts/verify/`), and assert
     `manifest.phase2["pinyin-phonemes.json"].entries === 59`,
     `manifest.phase2["character-tags.json"].entries === 100`,
     `manifest.phase2["word-tags.json"].entries === 200`; any mismatch fails (a disagreement is a failure
     line, never a silent pass). The two filtered counts (HSK 1–2 coverage 1,244/1,261-of-11,042 and
     grammar 16-of-21) are excluded from the agreement clause and recorded as an **open implementation
     question for the architect** (manifest records only `{entries, sha256}` per file; teaching the
     checksum generator filtered counts is out of scope).
  5. **Real exit code:** `process.exitCode = result.ok ? 0 : 1` (after `prisma.$disconnect()`); a failing
     count exits non-zero (AC1).
  6. **Negative-test seam:** accept an optional `--actual <path>` flag that reads a JSON snapshot of the
     DB-derived counts (`{ tables, dataset }`) instead of querying Prisma, so a committed fixture can prove
     the non-zero exit deterministically without mutating a database. (Manifest is still read from disk in
     both modes.)
  7. **Header comment:** states the DB requirement (queries Prisma, runs only against a seeded database),
     the five settled expectations (D1 ≥500 floor; D3 16 L1–2 grammar rows), and the manifest-agreement
     scope (three file-representable counts; two filtered counts are the architect question).
- `apps/backend/scripts/__tests__/verify-seed-counts.test.ts` — **NEW**: imports `evaluateSeedCounts`;
  tests: a passing snapshot (all 26 tables + five dataset counts + manifest entries) → `ok: true`; reducing
  each of the five counts one at a time → `ok: false` with the failure line naming the count; a manifest
  disagreement (e.g. `pinyin-phonemes.json` entries 50) → `ok: false`.
- `apps/backend/scripts/__tests__/fixtures/verify-seed-counts.reduced.json` — **NEW**: a full `--actual`
  snapshot (26 table counts + dataset counts as measured today) with **one** count reduced — e.g.
  `dataset.handwritingSubset: 99` (all other counts at their measured values); the CLI run against it
  prints the ❌ line `Character isHskHandwritingSubset 99 (expected 100, diff -1)` and exits 1.
- `apps/backend/package.json` — **update**: add the packaged entry point next to the other `db:verify`
  scripts:
  `"db:verify:counts": "npx tsx scripts/verify/verify-seed-counts.ts"`.
  Run: `npm run db:verify:counts --workspace=@mandarin/backend`. **No gate-table row and no solar command**
  — it is not a numbered gate (it requires a seeded database); `check:solar-parity` reads only the numbered
  gate tables, so nothing there changes.
- `content/seed/manifest.json` — **update**: add
  `"grammar-patterns.json": { "entries": 21, "sha256": "3531b7a0700c4fab464f8c904f0db8d1612d2a84982d4c11156b57c2b2086933" }`
  (measured hash of `content/seed/phase2/grammar-patterns.json`). If `npm run db:checksum` is re-run per the
  AC, record its diff and **restore** the object-rooted entries the generator zeroes
  (`character-tags.json` 100, `word-tags.json` 200, `quiz-formats.json` 40, `grammar-patterns.json` 21) — see
  Challenge 1. The generator itself is not modified.
- `docs/guides/data/seed-pipeline.md` — **update**: runbook adds
  `npm run db:verify:counts --workspace=@mandarin/backend`; note the five dataset counts and the manifest
  agreement (measured: the guide has no manifest table — add the runbook line, not a new table unless
  desired; the `PinyinPhoneme` count row was already updated to 59 in 28.8).
- Story implementation doc + artifact §28.10 (before/after script output, the five assertion lines, the
  negative-test command + exit code + messages, the manifest diff and agreement output, the three-count
  scope + two exclusions, the pre-existing-failure note).

**The five dataset assertions (named lines in the script):**

| #   | Count                                                | Query                                                                                                                                                              | Expectation                                                                                                                |
| --- | ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------- |
| 1   | `PinyinPhoneme` 59 (21 initials + 38 finals)         | `prisma.pinyinPhoneme.count()` (already in the 26, literal 50 → 59) + `count({ where: { phonemeType: "initial" } })`, `count({ where: { phonemeType: "final" } })` | total `=== 59`, initials `=== 21`, finals `=== 38`                                                                         |
| 2   | 100 `isHskHandwritingSubset` flags                   | `prisma.character.count({ where: { isHskHandwritingSubset: true } })`                                                                                              | `=== 100`                                                                                                                  |
| 3   | 200 non-null `casualSpokenRank` values               | `prisma.word.count({ where: { casualSpokenRank: { not: null } } })`                                                                                                | `=== 200`                                                                                                                  |
| 4   | HSK 1–2 word→character coverage (from 28.2)          | reuse `checkHskWordCharacterCoverage` from `scripts/verify/word-character-coverage.ts` over the fetched HSK 1–2 sets; `coveredWords`                               | `coveredWords >= 500` (floor; today 1,244 covered of 1,244 distinct / 1,261 junction rows) and `unlinked/unresolved` empty |
| 5   | 16 HSK 1–2 `GrammarPattern` rows (L1 8 + L2 8 of 21) | `prisma.grammarPattern.count({ where: { hskLevel: { in: [1, 2] } } })`                                                                                             | `=== 16` (and `hskLevel: null` count `=== 0`)                                                                              |

The 26 existing unfiltered totals stay in the existing comparison loop; the pre-existing dev-DB `User`
mismatch (`12 vs 2`, recorded in Epic 27's carry-forward) is recorded as pre-existing, not "fixed".

**AC → assertion / query:**

| AC                                                                                                                                                                                                                        | Assertion / query                                                                                                                                                                                                                        | Where it lives                                                           | Kind                                                 |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ | ---------------------------------------------------- |
| `verify-seed-counts` reachable from a packaged script; exit code is its verdict (failing run exits non-zero)                                                                                                              | `npm run db:verify:counts --workspace=@mandarin/backend` (package.json `db:verify:counts`); `process.exitCode = result.ok ? 0 : 1`; artifact records command + exit code                                                                 | `apps/backend/package.json` + `verify-seed-counts.ts` + artifact         | Automated (script) + artifact record                 |
| Asserts the five counts: 59 phonemes (21/38), 100 flags, 200 ranks, coverage vs ≥500 floor, 16 grammar L1–2                                                                                                               | the five named lines table above; each prints a ✅/❌ line                                                                                                                                                                               | `verify-seed-counts.ts` + artifact                                       | Automated (script) + artifact record                 |
| Negative test reduces one count in a fixture and expects non-zero exit; fixture + output recorded                                                                                                                         | `npm run db:verify:counts --workspace=@mandarin/backend -- --actual scripts/__tests__/fixtures/verify-seed-counts.reduced.json` → exit 1; ❌ line naming the reduced count (`expected 100, diff -1`); unit tests reduce each of the five | fixture JSON + `scripts/__tests__/verify-seed-counts.test.ts` + artifact | Automated fixture test + artifact record             |
| Manifest gains `grammar-patterns.json` entry; agreement with manifest on 59 (pinyin-phonemes), 100 (character-tags), 200 (word-tags); disagreement fails; two filtered counts excluded and recorded as architect question | `manifest.phase2["grammar-patterns.json"] = { entries: 21, sha256: … }`; agreement assertions above; disagreement → failure line; architect question recorded in header comment + artifact                                               | manifest edit + `verify-seed-counts.ts` + artifact                       | Automated (script) + artifact record + open question |
| 26 existing unfiltered totals keep current expectations (except the related `PinyinPhoneme: 50→59`); a pre-existing failure is recorded as pre-existing                                                                   | before/after run of the script quoted; 25 literals unchanged; `PinyinPhoneme` 50→59; `User` mismatch recorded pre-existing                                                                                                               | script + artifact                                                        | Automated (script) + artifact record                 |
| DB requirement stated; two settled expectations (D1 floor; D3 16 rows) carried                                                                                                                                            | header comment of `verify-seed-counts.ts` ("queries Prisma — requires a seeded database"; D1 ≥500; D3 16) + artifact row                                                                                                                 | code comment + artifact                                                  | Code comment + artifact record                       |

**What the negative-test fixture looks like** (`apps/backend/scripts/__tests__/fixtures/verify-seed-counts.reduced.json`):

```json
{
  "tables": {
    "Character": 103006,
    "Radical": 20,
    "Tone": 5,
    "PinyinPhoneme": 59,
    "TonePair": 6,
    "ToneRule": 3,
    "PinyinSyllable": 2045,
    "MeasureWord": 52,
    "Component": 1777,
    "Passage": 6,
    "Word": 10943,
    "CharacterReading": 15582,
    "CharacterRadical": 2798,
    "CharacterHskLevel": 2971,
    "WordHskLevel": 11042,
    "WordCharacter": 21715,
    "PinyinCharacterMapping": 11798,
    "MeasureWordWord": 135,
    "CharacterComponent": 15742,
    "PhoneticCluster": 12,
    "PhoneticClusterMember": 254,
    "StrokeCategory": 5,
    "StrokeExtendedType": 8,
    "StrokeOrderRule": 5,
    "StrokeCategoryOrderRule": 9,
    "User": 2
  },
  "dataset": {
    "phonemeTotal": 59,
    "phonemeInitials": 21,
    "phonemeFinals": 38,
    "handwritingSubset": 99,
    "casualSpokenRank": 200,
    "hskCoverageWords": 1244,
    "hskCoverageUnlinked": 0,
    "hskCoverageUnresolved": 0,
    "grammarHsk1To2": 16,
    "grammarNullHskLevel": 0
  }
}
```

(The fixture reduces exactly one of the five counts — the writing flags 100 → 99; the run must print
`❌ Character isHskHandwritingSubset 99 (expected 100, diff -1)` and exit 1.)

**Do NOT do:**

- Do not lower an expectation to make a reduction pass; do not derive expectations from the manifest or
  the seed files (expectations are literals in code; the manifest is the record).
- Do not re-baseline the other 25 unfiltered totals; do not "fix" the pre-existing `User` mismatch.
- Do not modify the checksum generator to emit filtered counts, and do not add the two filtered counts to
  the manifest — record them as the architect question (28.10 Business Rule 6).
- Do not re-order/remove the 26 existing assertions; this story is additive (except the related
  `PinyinPhoneme: 50 → 59`).
- Do not add a numbered gate row or solar command for the verifier.

**Commit boundary:** one commit — subject
`feat(story-28-10): add five dataset counts to seed-count gate`.

---

### API Endpoints (existing — no change)

No endpoint is added, changed or removed by Epic 28. The three existing endpoints the stories reference are
quoted from `packages/shared-constants/src/index.js`:

- `POST /v1/tts` — route key `ttsAudio` (`:9`), body `{ text?, voice? }`, response `{ audioUrl, cached }`.
  Used as the **resolved reference** in 28.6 (no code change).
- `GET /v1/foundations/data/pinyin-tones` — route key `foundationsPinyinTones` (`:33`), returns the pool
  built from `PinyinPhoneme`, `Tone`, `TonePair`, `ToneRule` and `PinyinSyllable`. Its payload shape is
  unchanged; after 28.8 it carries 21 initials and 38 finals.
- `GET /v1/grammar/patterns` — route key `grammarPatterns` (`:64`), additive query filters `search`,
  `hskLevel`, `phase`, `page`, `pageSize` (already implemented in
  `GrammarNestController.list` → `GrammarService.listPatterns` → `GrammarRepository.findPatterns`). 28.7
  adds proof/regression cover only.

### Component Relationships

```
content/pinyin/pinyin.json ──build-reference-tables.ts──► content/seed/phase2/pinyin-phonemes.json
                                                                  │ (28.8: +9 rows → 59)
                                                                  ▼
                                                        prisma/seed.ts step 4 (syncTable, hash-gated)
                                                                  │
                                                                  ▼
                                                        PinyinPhoneme (Postgres)
                                                                  │
                                                                  ▼
                                    FoundationsService.getPinyinTonesPool ──► GET /v1/foundations/data/pinyin-tones

WordHskLevel (1,261 L1–2 rows) + WordCharacter (21,715) + Character (103,006)
        │ 28.2 checkHskWordCharacterCoverage (pure)  ◄── verify-pipeline.ts Phase 3 (DB) ──► exit 1 on fail
        │ 28.10 dataset count "coverage" ≥ 500 floor
        ▼
verify-seed-counts.ts ◄── manifest.json (3 file-representable counts) + five dataset literals + --actual fixture
        ▲
GrammarPattern (21; L1–2 = 16) ◄── 28.7 seed-time zero-null hskLevel assertion + grammar-api/controller tests
Character.frequencyRank (2,971 non-null) ◄── 28.9 @@index([frequencyRank]) + Core-300 query (artifact)
Word.casualSpokenRank (200) ◄── 28.5 seeded-table invariants; 28.6 route-level resolved TTS reference (artifact)
```

## Code Review Outcome

**Verdict: APPROVED** — three review rounds, `REJECTED` ×2 then `APPROVED`; the findings were fixed in
`d012a6a5` (`docs(epic-28): fix review truth-check findings`, the amended review-fix commit). What that
commit corrected, traced to the rules the reviews applied:

| #   | Class                | Finding                                                                                                         | Resolution                                                                                           |
| --- | -------------------- | --------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| 1   | doc↔code truth-check | `docs/architecture.md` still named `PinyinPhoneme` 50                                                           | updated to 59 (`d012a6a5`)                                                                           |
| 2   | doc↔code truth-check | the TTS guide called the word namespace retired, and did not record 28.6's assertion mechanism                  | word namespace restated as live; the Top 200 resolved-reference assertion recorded (`d012a6a5`)      |
| 3   | doc↔code truth-check | the D3 deferral receiver was not named as Epic 35                                                               | receiver corrected to Epic 35 — HSK 1–2 grammar authoring (`d012a6a5`)                               |
| 4   | reference freshness  | stale `verify-pipeline`/`schema.prisma`/`seed.ts` line references in the Epic 28 docs                           | references refreshed (`d012a6a5`)                                                                    |
| 5   | doc↔code truth-check | the seed-pipeline count table listed fewer than the 26 totals the verifier asserts                              | table widened to all 26 totals (`d012a6a5`)                                                          |
| 6   | test hardening       | the phoneme seed test's path resolution and the reduced fixture's use in the seed-count unit test were untested | path resolution hardened; the reduced fixture exercised in `verify-seed-counts.test.ts` (`d012a6a5`) |

### Carry-forward (recorded, deliberately not fixed here)

- **Checksum generator defect (pre-existing; no receiver nominated — architect question; unowned, recorded 2026-12-15):**
  `verify-pipeline.ts` records `entries: 0` for object-rooted phase-2 seed files; a `npm run db:checksum`
  re-run zeroes `character-tags.json` (100), `word-tags.json` (200), `quiz-formats.json` (40) and would
  zero `grammar-patterns.json` (21) and `chengyu.json`. Not fixed here (epic risk); the manifest is
  hand-restored after any checksum run, and the generator's fix has no nominated receiver yet.
- **Architect question — filtered counts in the manifest (unowned, recorded 2026-12-15):** the manifest records only per-file
  `{entries, sha256}`; the HSK 1–2 coverage figure (1,244 distinct / 1,261 junction rows out of 11,042) and
  the grammar L1–2 subset (16 of 21) have no manifest entry to agree with. Teaching the checksum generator
  to emit filtered counts is the architect's call (28.10 Business Rule 6). **Unowned — recorded
  2026-12-15, no receiver assigned.**
- **Verification honesty (recorded 2026-12-15):** 28-2 AC6 (seed re-run not performed), 28-5 AC5 (no
  full re-seed; seed value-idempotent), 28-8 AC5 (`db:checksum` not re-run) were ticked without the
  named verification; unticked/annotated partial in the BR stories. Epic 28 stays closed — no false
  claim.
- **Architect question — live-synthesis probe for the Top 200 audio (Epic 38 BR):** 28.6 asserts
  resolution through the existing capability's deterministic input gate + route reference (artifact-only).
  Whether to run a live `POST /v1/tts` synthesis for all 200 words (real signed URLs; 200 billable assets;
  live credentials) is recorded as an open question for Epic 38's BR (pre-generated two-speed assets).
- **Pre-existing dev-DB `User` mismatch:** `verify-seed-counts` reports `❌ User 12 (expected 2, diff 10)`
  and `npm run db:verify:counts` therefore exits 1 on it alone — 25/26 table totals and all five dataset
  lines pass. Recorded in Epic 27's carry-forward; not fixed here, and no expectation was lowered.
- **Pre-existing `check:load` red (gate 17):** the only finding is the tier-2 skill
  `quality-gates-tier-2` at 8,440 B against its 6,700 B registry budget. Not from this branch; no rule or
  doc file this epic touched is in the rule surface.
- **Pre-existing `typecheck:scripts` errors:** `npm run typecheck:scripts --workspace=@mandarin/backend`
  exits 2 on errors in `scripts/enrich/*` and `scripts/generate/*`;
  `scripts/verify/verify-seed-counts.ts` has none (recorded in the artifact §28.10 gates table).
- **`chengyu.json` absent from the manifest** (pre-existing, like `grammar-patterns.json` was); not in
  scope for this epic's three-count agreement.
- **`docs/guides/data/seed-pipeline.md` has no manifest table** despite 28.10's reference; the guide edits
  are the runbook command and the phoneme count row.
- **Epic 35 / EXP-01 deferrals** (127 grammar patterns; 80 radical records) and the 57-word / 117-character
  shortfalls stay named and unfilled.

## Epic Close — Documentation Duty

Phase 5 close, 2026-12-14 — every surface re-opened by name (`.github/skills/phase-close-epic/SKILL.md`):

| Surface                                  | Outcome                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `docs/architecture.md`                   | re-opened and verified current for Epic 28: `PinyinPhoneme` 59 in the seed-pipeline paragraph (fixed in `d012a6a5`), `GrammarPattern` 21 patterns, the additive `hskLevel` filter and `GET /v1/grammar/patterns` accurate, `last-verified` 2026-12-14. **Pre-existing, not fixed:** "32-step" seed (`seed.ts` logs `Step n/29`) and "Bucket A — 24 tables" — unrelated to Epic 28 and recorded only                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `README.md`, `apps/*/README.md`          | re-opened — no stale dataset counts: no phoneme count is printed anywhere; `README.md` says "21 KB-sourced grammar patterns" (matches the seeded 21); `apps/backend/README.md` and `apps/frontend/README.md` list the grammar `hskLevel` filter and HSK filtering with no count; no route added, so no endpoint-list change. Verified current, no edit                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `docs/knowledge-base/`, `docs/guides/`   | extracted: [hsk-dataset-verification.md](../../knowledge-base/data/hsk-dataset-verification.md) (new, index row added to `docs/knowledge-base/README.md`). Guides re-opened: `docs/guides/data/seed-pipeline.md` verified current (PinyinPhoneme 59 in the step table and the 26-total table, `db:verify:counts` runbook, five-count paragraph; dates bumped to 2026-12-14 in-commit because 28.8/28.10 edited the content without them) and `docs/guides/integrations/tts-audio-pipeline.md` verified current (word namespace live, §Top 200 resolved-reference assertion)                                                                                                                                                                                                                                                                |
| `docs/coverage.md`, `docs/README.md`     | `npm run generate:system-map` run then `npm run check:system-map` PASS; the generated diff is limited to the Epic 28 docs this close touched (status + KB row + date bumps)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Epic + story docs                        | all ten story BR + implementation pairs exist and report `completed`, every story AC boxed with a `_Verified` clause; epic AC1–AC7 ticked with measured verifiers and `## Close criteria, as met (2026-12-14)` added; BR and implementation front-matter `status: completed`; `.github/page-inventory.json` unchanged (`UI: none`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `.github/` rules the epic changed        | gate 21 verified present: Tier 1 row 21 in `.github/skills/quality-gates-tier-1/SKILL.md` (`npm run check:commit-message`), the enforced rule block in `docs/templates/commit-message-template.md`, the enforcement line in `docs/guides/conventions/git.md`, the `check:commit-message` script in `package.json` and `scripts/check-commit-message.mjs`; 0 findings PASS (15 checked at the Gate 13 evidence pass, 16 after this close commit)                                                                                                                                                                                                                                                                                                                                                                                            |
| Carry-forward receivers                  | verified already recorded: Epic 35 (`epic-35.md` `## Incoming from Epic 28`, ~127 patterns), EXP-01 (`epics-25-49.md`, radicals 21–100), Epic 36 (under its `## Incoming from Epic 27 (recorded 2026-12-13)`, the derived 100 + remaining 1,100), Epic 38 (two-speed audio assets already present). Added this close: the live-synthesis probe question as one bullet in `docs/planning/epics/epic-38.md` `## Incoming from Epic 28`                                                                                                                                                                                                                                                                                                                                                                                                       |
| Docs audit (`.github/skills/docs-audit`) | 12 checks run over the Epic 28 docs surface — endpoints (`ttsAudio` `/v1/tts`, `foundationsPinyinTones` `/v1/foundations/data/pinyin-tones`, `grammarPatterns` `/v1/grammar/patterns`), module names (`audio`, `foundations`, `grammar`), data source (Prisma; `content/` authoring only), tooling (no non-Vitest runner named), rename hygiene, links (`check:doc-links` 0 new) all clean. Findings: (1) MEDIUM — the ten story BRs carry an `## As-built outcome (2026-12-14)` section not in the story BR template, matching the Epic 27 precedent (`story-27-1`'s `## As-built deviation`), accepted and not restructured at close; (2) MEDIUM — `docs/guides/data/seed-pipeline.md` content edited by 28.8/28.10 without a date bump, fixed in this commit; (3) LOW — epic BR had no link to the implementation mirror, added. 0 HIGH |
