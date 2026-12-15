---
purpose: "Epic 27 implementation record — substrate and HSK rebase, measured against shipped code at close"
status: completed
last-verified: 2026-12-15
type: epic
---

# Epic 27: Lexical & Mastery Spine — Implementation

**BR Reference:** [`docs/business-requirements/epic-27-lexical-mastery-spine/README.md`](../../business-requirements/epic-27-lexical-mastery-spine/README.md)

**Status:** Completed

**Last Update:** December 15, 2026

---

## Technical Overview

Two milestones over one additive migration and one data rebase. M1 widens the SRS key and gives
`CharacterProgress` its single writer; M2 rebases the HSK counts, the word–HSK junction and the character
labels. `UI: none` — no route, component, page or page-anatomy ledger entry changes.

The measured starting state (2026-12-13) that the stories must move:

| Fact                                                                                    | Measured value                                                                   |
| --------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| `SrsCardState` unique key                                                               | `(userId, itemType, itemId)` — no dimension                                      |
| `CharacterProgress` writers in `apps/backend/src`                                       | **zero** (two readers: the character-count gate and the known-word ratio)        |
| `WordHskLevel` key                                                                      | `@@id([wordId])` — one level per word                                            |
| HSK source rows / distinct words                                                        | 11,092 / 10,943 (99 multi-level extras, 50 same-level duplicates, 11,042 pairs)  |
| `hsk-word-counts.js` at L6                                                              | 17,034 by the helper, 5,456 in its own comment (double-summed cumulative values) |
| Count values in the module                                                              | 2021 draft, not the 2025 syllabus                                                |
| `track` on the learner                                                                  | absent                                                                           |
| Seed tags (`is_hsk_handwriting_subset`, `casual_spoken_rank`, `is_foundational_anchor`) | absent                                                                           |

## Architecture Decisions

| #   | Decision                                                                     | Rationale                                                                                                     |
| --- | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| 1   | Nullable `skillDimension` + `NULLS NOT DISTINCT` unique index (hand-edited)  | Additive, and a nullable column in a plain unique index would accept duplicate legacy rows                    |
| 2   | `itemType: "word"`, `itemId = Word.id`, no second lexical table              | One canonical lexical row; avoids the R-01/R-06 drift a `LanguageItem` would create                           |
| 3   | `track` on `PhaseGate`, nullable, append-only `LearnerTrackHistory`          | `PhaseGate` is the learner record; identity must not carry pedagogy; an unchosen track is `null`              |
| 4   | `CharacterProgress` written by `digital_recognition` in the same transaction | One source, one projection, no sync job, no fourth state layer                                                |
| 5   | Three seed tags as indexed columns                                           | Composers filter on them; Prisma cannot index a JSON path                                                     |
| 6   | Counts as new/cumulative pairs; `HSK_SYLLABUS` selects the standard          | The double-sum bug is unexpressible with two fields; the corpus is 2021-derived while the product claims 2025 |
| 7   | Reader "known" = the recognition projection, derived level as fallback       | One definition across the library and the gate; a cold learner still gets an answer                           |

## Stories

| Story | Title                                             | Implementation doc                                                                                 | Status                                            |
| ----- | ------------------------------------------------- | -------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| 27.1  | SRS Skill Dimension Migration                     | [`story-27-1-srs-skill-dimension-migration.md`](story-27-1-srs-skill-dimension-migration.md)       | Completed                                         |
| 27.2  | Word as a Subject and the Four-Dimension Set      | [`story-27-2-word-subject-four-dimensions.md`](story-27-2-word-subject-four-dimensions.md)         | Completed                                         |
| 27.3  | Learner Track and Append-Only History             | [`story-27-3-learner-track-and-history.md`](story-27-3-learner-track-and-history.md)               | Completed                                         |
| 27.4  | Character Progress: One Writer and a Parity Proof | [`story-27-4-character-progress-single-writer.md`](story-27-4-character-progress-single-writer.md) | Completed                                         |
| 27.5  | HSK Counts and the Syllabus Flag                  | [`story-27-5-hsk-counts-and-syllabus-flag.md`](story-27-5-hsk-counts-and-syllabus-flag.md)         | Completed                                         |
| 27.6  | Word–HSK Junction: Multi-Level Tags Survive       | [`story-27-6-word-hsk-junction-multilevel.md`](story-27-6-word-hsk-junction-multilevel.md)         | Completed                                         |
| 27.7  | Character Rebase and the Three Seed Tags          | [`story-27-7-character-rebase-and-seed-tags.md`](story-27-7-character-rebase-and-seed-tags.md)     | Completed                                         |
| 27.8  | Reader Known-Word Re-Point                        | [`story-27-8-reader-known-word-repoint.md`](story-27-8-reader-known-word-repoint.md)               | Completed                                         |
| 27.9  | Docs and Verification Artifact                    | [`story-27-9-docs-and-verification-artifact.md`](story-27-9-docs-and-verification-artifact.md)     | Completed _(corrected 2026-12-15: was `Planned`)_ |

## Code Review Outcome

No separate reviewer pass was run (single-owner branch, no review link). The self-audit that stood in for it is
the verification artifact: every claim is a command output, and the two unmet acceptance criteria are named
rather than ticked.

| #   | Severity | Finding                                                                                                                                               | Resolution                                                                                   |
| --- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| 1   | major    | `NULLS NOT DISTINCT` is a hand-edited clause Prisma cannot express; a regenerated migration would silently drop it and re-admit duplicate legacy rows | read-only integration test fails if the clause disappears                                    |
| 2   | major    | the P0-1 guard ledger pins absolute line numbers, so every edit above a declaration re-pins it (happened twice)                                       | re-pinned with dispositions re-reviewed; carried forward: key the ledger by declaration text |
| 3   | major    | the character corpus cannot be relabelled without the syllabus list; the handwriting subset is therefore derived, not official                        | measured and labelled in the data file; carried to epics 36/28                               |
| 4   | minor    | `verify-seed-counts` reports `User 12 vs 2` and `check:load` reports always-on +1,428 B                                                               | pre-existing dev/data and rule-budget debt; neither file is touched by this branch           |

### Carry-forward (recorded, deliberately not fixed here)

- The reversal SQL for all four migrations has not been executed (no scratch database); run it before merge.
- The 50 same-level duplicate rows in `phase1/hsk-words.json` are collapsed, not repaired at the source.
- `word` is not yet in the `getReviewItems` SRS prefetch list; it needs a dimension-aware key first (27.8 / 35).
- The P0-1 ledger's line-number pinning is fragile; keying by declaration text would remove the recurring re-pin.
- **Scope reconciliation (recorded 2026-12-15):** Epic 27 stays `completed`/closed and is not reopened. BR 27-7 AC1/AC3 (label reconciliation, stroke resolution) and 27-7 AC4's 1,200-entry source-list transcription → **Epic 36**; the 117-character gap → **Epic 28 → EXP-01**; 27-1 AC4 (migration reversal on a scratch DB) remains a deferred verification gap; 27-9 AC5 corrected (PR/Merge/Key Commit `TBD` carried at close). Implementation story headers 27-1…27-8 now read `Completed` (the earlier "In Progress — awaiting the commit gate" text is preserved as history) and the 27.9 story-table row is corrected to `Completed`.

## Epic Close — Documentation Duty

| Surface                                | Outcome                                                                                                                                                                                    |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `docs/architecture.md`                 | checked — no schema map section names `SrsCardState`/`PhaseGate`, so nothing to update; the new tables are named here instead                                                              |
| `README.md`, `apps/*/README.md`        | checked — no quick-start or endpoint list changes (no route added)                                                                                                                         |
| `docs/knowledge-base/`, `docs/guides/` | extracted: [seed-pipeline.md](../../guides/data/seed-pipeline.md) (junction + tag derivations). KB article: [lexical-mastery-spine.md](../../knowledge-base/data/lexical-mastery-spine.md) |
| `docs/coverage.md`, `docs/README.md`   | `npm run generate:system-map` run; `check:system-map` PASS                                                                                                                                 |
| Epic + story docs                      | all nine story pairs exist, ACs boxed with verifiers, statuses completed, deviations recorded                                                                                              |
