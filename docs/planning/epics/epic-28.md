---
purpose: "HSK 1-2 + Top 200 dataset — re-tag and complete the existing corpus to the pack's dataset definition. Carries MVP-02."
status: ratified
last-verified: 2026-12-12
type: planning
---

# Epic 28 — HSK 1-2 + Top 200 Dataset _(Sprint 1-2, Foundation)_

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

**Dependencies:** needs 27 (the widened `WordHskLevel` key and the three seed tags). **Blocks:** 29, 30, 35-41, 46, 47.

**Close criteria:** content verification artifact with the counts, the sources and the negative test on
`verify-seed-counts`; Tier 1 + Tier 2.

## Incoming from Epic 27 (recorded 2026-12-13)

- The word corpus is **57 distinct words short** of the syllabus's 11,000 (10,943 today). The delta is named and
  assigned here; do not add synthetic rows to close it.
- 50 same-level duplicate rows in `content/seed/phase1/hsk-words.json` are collapsed by the
  `(wordId, hskLevel)` key, not repaired at the source.
- The character corpus is **117 characters short** of the 3,088 ceiling (2,971 labelled).

---

Back to the index: [Epic Plan 25-49](../epics-25-49.md)
