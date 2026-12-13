---
purpose: "Epic 27 implementation record — substrate and HSK rebase, measured against shipped code at close"
status: planned
last-verified: 2026-12-13
type: epic
---

# Epic 27: Lexical & Mastery Spine — Implementation

**BR Reference:** [`docs/business-requirements/epic-27-lexical-mastery-spine/README.md`](../../business-requirements/epic-27-lexical-mastery-spine/README.md)

**Status:** Planned — no code written

**Last Update:** December 13, 2026

---

## Technical Overview

Two milestones over one additive migration and one data rebase. M1 widens the SRS key and gives
`CharacterProgress` its single writer; M2 rebases the HSK counts, the word–HSK junction and the character
labels. `UI: none` — no route, component, page or page-anatomy ledger entry changes.

The measured starting state (2026-12-13) that the stories must move:

| Fact                                                        | Measured value                                                                 |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------- |
| `SrsCardState` unique key                                   | `(userId, itemType, itemId)` — no dimension                                      |
| `CharacterProgress` writers in `apps/backend/src`           | **zero** (two readers: the character-count gate and the known-word ratio)        |
| `WordHskLevel` key                                          | `@@id([wordId])` — one level per word                                            |
| HSK source rows / distinct words                            | 11,092 / 10,943 (99 multi-level extras, 50 same-level duplicates, 11,042 pairs)  |
| `hsk-word-counts.js` at L6                                  | 17,034 by the helper, 5,456 in its own comment (double-summed cumulative values) |
| Count values in the module                                  | 2021 draft, not the 2025 syllabus                                                |
| `track` on the learner                                      | absent                                                                           |
| Seed tags (`is_hsk_handwriting_subset`, `casual_spoken_rank`, `is_foundational_anchor`) | absent                                                             |

## Architecture Decisions

| #   | Decision                                                                    | Rationale                                                                                       |
| --- | --------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| 1   | Nullable `skillDimension` + `NULLS NOT DISTINCT` unique index (hand-edited)  | Additive, and a nullable column in a plain unique index would accept duplicate legacy rows       |
| 2   | `itemType: "word"`, `itemId = Word.id`, no second lexical table              | One canonical lexical row; avoids the R-01/R-06 drift a `LanguageItem` would create              |
| 3   | `track` on `PhaseGate`, nullable, append-only `LearnerTrackHistory`          | `PhaseGate` is the learner record; identity must not carry pedagogy; an unchosen track is `null` |
| 4   | `CharacterProgress` written by `digital_recognition` in the same transaction | One source, one projection, no sync job, no fourth state layer                                   |
| 5   | Three seed tags as indexed columns                                          | Composers filter on them; Prisma cannot index a JSON path                                        |
| 6   | Counts as new/cumulative pairs; `HSK_SYLLABUS` selects the standard          | The double-sum bug is unexpressible with two fields; the corpus is 2021-derived while the product claims 2025 |
| 7   | Reader "known" = the recognition projection, derived level as fallback       | One definition across the library and the gate; a cold learner still gets an answer               |

## Stories

| Story | Title                                     | Implementation doc                                                                                         | Status  |
| ----- | ----------------------------------------- | ---------------------------------------------------------------------------------------------------------- | ------- |
| 27.1  | SRS Skill Dimension Migration             | [`story-27-1-srs-skill-dimension-migration.md`](story-27-1-srs-skill-dimension-migration.md)               | In Progress |
| 27.2  | Word as a Subject and the Four-Dimension Set | [`story-27-2-word-subject-four-dimensions.md`](story-27-2-word-subject-four-dimensions.md)              | In Progress |
| 27.3  | Learner Track and Append-Only History     | [`story-27-3-learner-track-and-history.md`](story-27-3-learner-track-and-history.md)                       | In Progress |
| 27.4  | Character Progress: One Writer and a Parity Proof | [`story-27-4-character-progress-single-writer.md`](story-27-4-character-progress-single-writer.md) | In Progress |
| 27.5  | HSK Counts and the Syllabus Flag          | [`story-27-5-hsk-counts-and-syllabus-flag.md`](story-27-5-hsk-counts-and-syllabus-flag.md)                 | In Progress |
| 27.6  | Word–HSK Junction: Multi-Level Tags Survive | [`story-27-6-word-hsk-junction-multilevel.md`](story-27-6-word-hsk-junction-multilevel.md)               | In Progress |
| 27.7  | Character Rebase and the Three Seed Tags  | [`story-27-7-character-rebase-and-seed-tags.md`](story-27-7-character-rebase-and-seed-tags.md)             | In Progress |
| 27.8  | Reader Known-Word Re-Point                | [`story-27-8-reader-known-word-repoint.md`](story-27-8-reader-known-word-repoint.md)                       | In Progress |
| 27.9  | Docs and Verification Artifact            | [`story-27-9-docs-and-verification-artifact.md`](story-27-9-docs-and-verification-artifact.md)             | Planned |

## Epic Close — Documentation Duty

Filled at Phase 5. Surfaces that must each record an outcome:

| Surface                                | Outcome                                    |
| -------------------------------------- | ------------------------------------------ |
| `docs/architecture.md`                 | pending — the SRS key and learner record   |
| `README.md`, `apps/*/README.md`        | pending                                    |
| `docs/knowledge-base/`, `docs/guides/` | pending — the count derivation and the flag |
| `docs/coverage.md`, `docs/README.md`   | pending — system map regeneration          |
| Epic + story docs                      | pending                                    |
