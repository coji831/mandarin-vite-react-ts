---
purpose: "HSK 1-2 + Top 200 dataset — re-tag and complete the existing corpus to the pack's dataset definition. Carries MVP-02."
status: ratified
last-verified: 2026-12-16
type: planning
epic-status: completed
dependencies: [27]
---

# Epic 28 — HSK 1-2 + Top 200 Dataset _(Sprint 1-2, Foundation)_

> **Measured premise corrected 2026-12-14 — four of this epic's six headline numbers describe the
> syllabus or have no source in the tree; the other two (100 writing flags, 200 casual ranks) are already
> true in the corpus.** The Goal and boundary below were re-measured on 2026-12-14 against the phase-2
> seed and the schema: `content/seed/phase2/word-hsk-levels.json` holds 11,042 `WordHskLevel` rows with
> **1,261 already tagged L1–L2** (497 + 764); `content/seed/phase2/character-hsk-levels.json` labels
> 2,971 characters, **599 of them L1–L2** (300 + 299); `content/seed/phase2/character-tags.json` already
> carries **exactly 100** writing-subset ids and `content/seed/phase2/word-tags.json` already populates
> `casualSpokenRank` for **200** rows; `content/seed/phase2/grammar-patterns.json` holds **21**
> `GrammarPattern` rows — L1 8 · L2 8 · L3 2 · L4 3 — every one HSK-tagged;
> `content/seed/phase2/pinyin-phonemes.json` holds **50** rows (18 initials + 32 finals) and **no `io`
> row**; `content/seed/phase2/pinyin-syllables.json` holds **2,045** syllables. `audioAssetUri` appears
> nowhere in `apps/backend/prisma/schema.prisma`, the seed or the code, and `Character` carries **no**
> `@@index([frequencyRank])` — the only such index is on `Word` (`schema.prisma:507`; line refreshed
> 2026-12-15, was `:475` at measurement). **Updated 2026-12-15:** Story 28.9 added
> `Character.@@index([frequencyRank])` (`schema.prisma:269`), so the "no index" line is pre-28.9 history. The owner settled
> six decisions on those measurements:
>
> - **D1 — HSK 1–2 words are a floor of ≥500**, asserted over the **1,261 existing L1–L2 `WordHskLevel`
>   junction rows**, not an exact target of 500. Decided 2026-12-14 (owner).
> - **D2 — recognition characters are a floor of ≥371**, asserted over the **599 labelled L1–L2
>   characters**; no recognition column exists and none is added. Decided 2026-12-14 (owner).
> - **D3 — the 148 grammar figure is withdrawn.** The tree holds **21** `GrammarPattern` rows, all
>   HSK-tagged, in `content/seed/phase2/grammar-patterns.json`; the 148 is `deferred` to **Epic 35 —
>   HSK 1–2 grammar authoring (recorded 2026-12-14)**. Decided 2026-12-14 (owner).
> - **D4 — no `audioAssetUri` column is added.** The Top 200 resolve to audio through the existing
>   `ttsAudio: "/v1/tts"` reference (`packages/shared-constants/src/index.js:9`), asserted in the
>   verification artifact. Decided 2026-12-14 (owner).
> - **D5 — phonemes go 50 → 59 by adding nine rows** (c, s, z; er, üan, ün, ueng, ê, apical-i); **`io`
>   never existed**, so AC6's "dropping `io`" clause is withdrawn. `PinyinSyllable` parity is measured by
>   query — the 2,045 rows are not regenerated. Decided 2026-12-14 (owner).
> - **D6 — the `Character` `@@index([frequencyRank])` migration is in scope** as the epic's one
>   migration; Core-300 stays an artifact query. Decided 2026-12-14 (owner).
>
> How the seven rough ACs read now — every number stays in place and nothing is renumbered: **AC1** and
> **AC2** survive as **floors** (AC1 asserts coverage over ≥500 of the 1,261 junction rows and reports
> the 21,715-row junction total; AC2 keeps the 100 writing flags exact and guarded, drawn from a **≥371**
> floor over the 599 labelled characters, with the citation as the work); **AC3** keeps its rank
> invariants and its audio half becomes the existing `ttsAudio` reference, never a column; **AC4** is the
> **21** patterns, HSK-tagged and queryable by level, with the 148 withdrawn; **AC5** is unchanged;
> **AC6** is 59 by nine-row addition, the `io` clause withdrawn and syllable parity measured rather than
> regenerated; **AC7** is unchanged — the index migration plus Core-300 as a query. The body below stands
> as the original plan.
>
> **Scope record:** [`docs/business-requirements/epic-28-hsk-dataset/README.md`](../../business-requirements/epic-28-hsk-dataset/README.md)
> carries the D1–D6 decisions, the A1–A15 measurement table and the deferral table, and it **supersedes
> the rough ACs in this file** — read it for the resolved expectation behind each AC above.

**Goal:** the corpus already has 82 MB of words, characters, radicals, strokes, pinyin, grammar and
chengyu. This epic makes it _answer the pack's questions_: 500 HSK 1-2 words, 371 recognition characters,
the 100-character writing subset, 148 grammar points, and the Top 200 spoken glue words with casual rank
and audio metadata. It adds no new learning content.

**Carries:** MVP-02.

**Boundary — IN:**

- **Cross-link** every HSK 1-2 word to its constituent recognition characters through the existing
  `WordCharacter` junction, and assert coverage rather than assuming it.
- **Verify the 100-character writing subset** against the official HSK 3.0 list, with the count and the
  source recorded; re-verify at BR, since A27 could not load the syllabus PDF.
- **Top 200 glue words** flagged with `casual_spoken_rank` 1-200, each with native-speed and
  learner-speed audio metadata (`audio_asset_uri` presence asserted, not assumed).
- **Grammar** tagged to HSK 1-2 (70 → 148 structures) over the existing `GrammarPattern` rows.
- **Seed manifest** updated so `verify-seed-counts` fails when any of these counts regresses.
- **Overlap is shared, not duplicated:** a glue word that is also HSK 1-2 keeps one `Word` row.

- **Pinyin phoneme layer** (carried from the retired Epic 27-M1): 18+32 symptoms → **21+38 = 59**,
  adding c/s/z, er/üan/ün/ueng/ê/apical-i and dropping `io`. Content-affecting: every pronunciation drill
  and the tone gate's own model read it, so it lands with the dataset, not after.
- **Radical expansion path** (carried from the retired Epic 27-M1): 20 → 50 → 100 content-validated
  radicals, plus Core-300 derived from the top 300 by `frequencyRank`, with `@@index([frequencyRank])` on
  `Character`. The research keeps radicals as authoring material rather than a track, which is exactly why
  this is a data job here.

**Boundary — NON-GOALS (OUT):** HSK 3-4 content (post-v1, EXP-01); new readings, new chengyu, new readers; any UI.

**Rough AC (7):**

1. Every HSK 1-2 word resolves to constituent characters; the junction count is reported, not inferred.
2. Exactly 100 characters carry the writing-subset flag, with the syllabus source cited in the artifact.
3. The Top 200 carry casual rank 1-200 with no gap and no duplicate rank; each has an audio reference.
4. 148 grammar patterns are tagged HSK 1-2 and are queryable by level.
5. `verify-seed-counts` fails on any of the five counts above being reduced — proven by a deliberate
   reduction in the test fixture.
6. `PinyinPhoneme` holds 21 initials and 38 finals (59 total), `io` is absent, and the seed + manifest
   counts agree.
7. `Character` carries `@@index([frequencyRank])`, and the Core-300 set is derivable by query in the
   verification artifact.

**UI scope:** `UI: none` (content and seed).

**Dependencies:** needs 27 (the widened `WordHskLevel` key and the three seed tags). **Blocks:** the epics whose dependency lines declare this epic — 35 (dataset), 36 (subset tags), 38 (audio/tags), 39 (content) and 46 (HSK 1–2 dataset). Epic 29 owns its own 20-item dataset (Epic 28 never built it) and Epic 30 withdrew the preview-content dependency. _(Corrected 2026-12-15: the former "Blocks: 29, 30, 35-41, 46, 47" was stale; the dependency lines of 37, 40, 41 and 47 do not list 28.)_

**Close criteria:** content verification artifact with the counts, the sources and the negative test on
`verify-seed-counts`; Tier 1 + Tier 2.

## Incoming from Epic 27 (recorded 2026-12-13)

- The word corpus is **57 distinct words short** of the syllabus's 11,000 (10,943 today). The delta is named and
  assigned here; do not add synthetic rows to close it.
- 50 same-level duplicate rows in `content/seed/phase1/hsk-words.json` are collapsed by the
  `(wordId, hskLevel)` key, not repaired at the source.
- The character corpus is **117 characters short** of the 3,088 ceiling (2,971 labelled).

---

## Planning reconciliation (recorded 2026-12-15)

Owner-approved fix pass on the Epic 27–30 planning docs (2026-12-15). **Epic 28 stays closed/completed and is not reopened.** The deferral register in the BR README is reconciled against the receiving files; verification honesty and unowned architect questions are recorded.

- **Receiving records completed (audit gaps closed):**
  - 57-distinct-word and 117-character shortfalls → **EXP-01** row in [epics-25-49.md](../epics-25-49.md) (recorded 2026-12-15).
  - The tone gate's own model (does not exist yet) → [epic-29.md](epic-29.md) `## Incoming from Epic 28 (recorded 2026-12-15)`.
  - Measured spoken frequency replacing the `frequencyRank` order → [epic-35.md](epic-35.md) and [epic-38.md](epic-38.md) `## Incoming from Epic 28` (recorded 2026-12-15).
  - The 28-4 AC5 writing-list transcription and the 1,100 writing characters → [epic-36.md](epic-36.md) `## Incoming from Epic 28 (recorded 2026-12-15)`.
  - The 28-6 AC4 report-only verdict's promotion story (Epic 38) → [epic-38.md](epic-38.md) `## Incoming from Epic 28` (recorded 2026-12-15).
  - 28-7 AC4 grammar authoring (~127 patterns) → Epic 35 (existing incoming, 2026-12-14); radicals 21–100 → EXP-01 (existing).
  - The BR deferral register's claim that "every deferral now names a receiver" is now backed by actual receiving records (2026-12-15).
- **Verification honesty (2026-12-15):** three BR story ACs were ticked while the named verification was explicitly not performed — 28-2 AC6 (seed re-run not performed), 28-5 AC5 (no full re-seed; the seed is value-idempotent, not zero-write), 28-8 AC5 (`npm run db:checksum` was not re-run). They are unticked and annotated as partial in the BR stories; the delivered implementation claims are unchanged and **Epic 28 stays closed** — no false claim.
- **Unowned architect questions/defects (dated note, no receiver assigned):** the pre-existing checksum-generator defect (`verify-pipeline.ts` writes `entries: 0` for object-rooted phase-2 seed files) and the filtered-counts manifest question (HSK 1–2 coverage 1,244 distinct / 1,261 junction rows of 11,042; grammar 16 of 21 — the manifest stores per-file `{entries, sha256}` only) remained **unowned architect questions**; recorded in the implementation README `### Carry-forward` (2026-12-15). **Owners assigned 2026-12-16 (S-16):** **Epic 36** (writing-content checksum/manifest) and **Epic 46** (HSK exam-prep counts) — no longer unowned.

Back to the index: [Epic Plan 25-49](../epics-25-49.md)
