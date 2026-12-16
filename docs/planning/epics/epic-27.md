---
purpose: "Lexical & mastery spine — one canonical word, four independent skill dimensions, a per-learner track, and the HSK 3.0 rebase. Absorbs epics 27 and 28."
status: ratified
last-verified: 2026-12-16
type: planning
epic-status: completed
dependencies: []
---

# Epic 27 — Lexical & Mastery Spine _(Sprint 1-2, Foundation)_

**Goal:** make one word learnable four ways. `Word` becomes the canonical lexical item, `SrsCardState`
gains a skill dimension and a widened key so a word holds `audio_spoken`, `digital_recognition`,
`handwriting` and `grammar_usage` independently (BM-4's two tracks share this one lexical layer), the learner gains a `track`, and the HSK 3.0 counts are
settled. Every other new epic reads this and nothing else.

**Carries:** MVP-01, plus the retired 27-M2 rebase and the retired 28 migration.

**Absorbs:** the retired epics 27 (gate & data calibration, HSK 2025 rebase) and 28 (review & SRS integrity), in the pre-rescope numbering.

**Boundary — IN:**

- **`skillDimension`** on `SrsCardState`, nullable, plus the unique key widened from
  `(userId, itemType, itemId)` to `(userId, itemType, itemId, skillDimension)`. Additive only: the FSRS
  4-state ladder, the interval-doubling semantics and the reserved pgvector column are untouched.
- **`itemType: "word"`** as a first-class subject kind with `itemId = Word.id`. No second lexical table:
  the pack's own R-01/R-06 risks are what a parallel `LanguageItem` would create.
- **The four dimensions** as the closed set: `audio_spoken`, `digital_recognition`, `handwriting`,
  `grammar_usage`. Rows appear only as a dimension is studied.
- **`CharacterProgress` gets exactly one writer** — the recognition dimension — and is read as a
  projection. The three-layer state smell (`ReviewItem`, `SrsCardState`, `CharacterProgress`) must be
  consolidated by this epic, never extended with a fourth layer.
- **`track`** on the learner: `fast_casual` | `standard_hsk`, plus an append-only switch history. Nothing
  reads it yet except the composers in 35/38.
- **HSK rebase (from 27-M2):** `hsk-word-counts.js` band-end mis-sum fix; `HSK_SYLLABUS` flag; 10,943-word
  reconciliation; `WordHskLevel` key widened to `@@id([wordId, hskLevel])` so multi-level tags survive;
  character total 3,088; L1-6 cumulative labels 300/500/1,000/2,000/3,600/5,400.
- **Three seed tags:** `is_hsk_handwriting_subset`, `casual_spoken_rank`, `is_foundational_anchor`.
- **PII isolation (F-07, recorded 2026-12-16):** `UserAccount.encrypted_pii_profile` is stored
  separately from the pseudonymous `user_id`; no `ActivityEvent` or telemetry row carries raw PII, and
  staging data carries zero raw PII (asserted in Epic 48).

**Boundary — NON-GOALS (OUT):** any new content above HSK 2 (that is 28); the writing surface (36); the
pivot and bridge (40, 41); any user-visible surface except the `track` value; `srs-core`/FSRS scheduling
(45). _(Corrected 2026-12-16: was "34", old numbering — new 34 is the AI Gateway; FSRS is 45.)_

**Rough AC (6):**

1. **Migration is additive and lossless.** `ReviewItem` keeps every column and stays the live legacy
   writer; no existing review flow changes behaviour; the full suite passes before and after.
2. **A word holds four independent dimensions.** Writing `audio_spoken` for a word leaves
   `digital_recognition` and its interval untouched (integration test on the widened key).
3. **Multi-level HSK tags survive.** A word tagged HSK 3 and HSK 4 under the 2025 syllabus keeps both
   rows; the reconciliation total equals 10,943 or the rebased figure, with the arithmetic in the
   verification artifact.
4. **Exactly 100 HSK 1-2 characters** carry `is_hsk_handwriting_subset = true` with a valid stroke-vector
   reference; no non-subset character is flagged. _(Recorded 2026-12-15 — **scope moved, not delivered in
   Epic 27**: the syllabus writing-list transcription and the stroke-resolution check are carried to
   **Epic 36**; the 117-character content gap to **Epic 28 → EXP-01**. Epic 27 stays closed/completed on
   its delivered scope; see `## Planning reconciliation (recorded 2026-12-15)`.)_
5. **`casual_spoken_rank` is populated for the Top 200 and is documented as derived from
   `frequencyRank`**, not measured spoken frequency, in the same commit that adds it.
6. **One writer for `CharacterProgress`.** A parity test shows the projection agreeing with the
   recognition dimension after an arbitrary rating sequence.

**UI scope:** `UI: none` (data and substrate).

**Dependencies:** none — this is the first epic of the dual-path plan. **Blocks:** every later epic whose dependency line declares this epic — 28, 30, 32, 34, 35, 36, 37, 38, 39, 40, 41, 42, 44, 45, 46, 47 (plus 43, 48 and 49 transitively); not a declared dependency of 29, 31 or 33. _(Corrected 2026-12-15: the former "Blocks: 28-48" was overbroad and contradicted those dependency lines.)_

**Close criteria:** story docs + impls; Tier 1 + Tier 2 (backend type-check, full suite, backend-audit);
verification artifact recording the migration shape, the 3,088 / 10,943 reconciliation and the
projection-parity evidence.

## Retired scope — where it went

The dual-path rescope retired the pre-rescope epics 27, 28, 32, 35 and 40. Every item in them has a home,
and the four that had none were assigned by the owner on 2026-12-12:

| Retired item                                                                             | New home                         |
| ---------------------------------------------------------------------------------------- | -------------------------------- |
| HSK 2025 rebase: 3,088 chars, 10,943 words, `WordHskLevel` junction fix                  | **this epic**                    |
| `SrsCardState` migration and the four-dimensional mastery vector                         | **this epic**                    |
| Pinyin phoneme layer — 18+32 → 21+38 = 59                                                | **28**                           |
| Radical expansion 20 → 50 → 100, plus Core-300 by `frequencyRank`                        | **28**                           |
| Review-behaviour calibration: quiz-failure → review, item-type unification, interleaving | **35**                           |
| Q8 comprehension and P3→4 gate reachability                                              | **35**                           |
| Old 32 suggestions recommender                                                           | **39**                           |
| Old 40 `LearnerProfile` + "Next for you"                                                 | **40** (pivot replaces it)       |
| Old 35 eval harness                                                                      | dropped, already deferred by A35 |

Nothing is deleted without a line saying where it went. If a later decision drops one of these, record it
here rather than removing the row.

---

## Planning reconciliation (recorded 2026-12-15)

Owner-approved fix pass on the Epic 27–30 planning docs (2026-12-15). **Epic 27 stays closed/completed and is not reopened**; the dated history is kept, and the scope that was not delivered is recorded as moved.

- **Epic AC4 (100-flag + stroke reference) — scope moved, not delivered.** The 2025 syllabus writing list is image-only and was not transcribed in Epic 27; the transcription and a network-capable stroke-resolution check (CDN `hanzi-writer-data`) move to **Epic 36** (writing surface). The 117-character content gap (2,971 labelled vs 3,088) moves to **Epic 28 → EXP-01**; the EXP-01 row in [epics-25-49.md](../epics-25-49.md) now records both the 57-word and 117-character shortfalls (2026-12-15). Story 27-7 AC1/AC3 stay unticked as scope-moved; 27-7 AC4 is unticked and split — the derived 100 is delivered and documented, the 1,200-entry source-list transcription → **Epic 36**.
- **27-1 AC4 (migration reversal on a scratch DB) — remains an open/deferred verification gap** (not delivered; no scratch database). Recorded honestly at epic close; **owner assigned 2026-12-16 (S-16): Epic 32** (migration-substrate verification).
- **27-9 AC5 corrected** (unticked 2026-12-15): PR/Merge/Key Commit are literal `TBD` on the story pairs at close, so "no literal `TBD` left on a merged story" was not met.
- **Internal status contradictions corrected in the BR/implementation pack (2026-12-15):** BR story bodies 27-3…27-9 read `Completed` (matching front-matter/README), implementation story headers 27-1…27-8 read `Completed` with the earlier "In Progress — awaiting the commit gate" text preserved as history, and the implementation README 27.9 row reads `Completed`.
- **Receiving records:** `## Incoming from Epic 27 (recorded 2026-12-15)` added to [epic-38.md](epic-38.md) for track-weighted composition. The deferral rows are reconciled: the 57-word delta → Epic 28 → EXP-01; the settings surface for the syllabus flag → Epic 30 deferred it (Q7, 2026-12-15) and the explicit owner is now **Epic 37** (settings surface / configurable target), with **Epic 46** consuming the per-learner `syllabusPreference`; FSRS scheduling over the four dimensions → Epic 45 (corrected 2026-12-16: old "34, 45" — new 34 is the AI Gateway, never FSRS).
- **27-5 AC7 premise note (recorded 2026-12-16, S-13):** the environment-only `HSK_SYLLABUS` flag has **no runtime consumer**; the runtime syllabus source of truth is the per-learner `PhaseGate.syllabusPreference` (`"2025"` only, Q3), which Epic 46 reads. Epic 46's "consumer" obligation is satisfied against that per-learner preference (same premise note recorded in the 27-5 story BR/impl).

Back to the index: [Epic Plan 25-49](../epics-25-49.md)
