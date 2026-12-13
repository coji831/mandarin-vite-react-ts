---
purpose: "How one lexical item carries four independent skill schedules, one learner track, and a syllabus-selected count series"
status: active
last-verified: 2026-12-13
type: guide
---

# Lexical & Mastery Spine

**Category:** Data Architecture
**Last Updated:** December 13, 2026
**Difficulty:** Advanced

## Problem

A word can be recognised in text but not written from memory, and understood in a sentence but not produced
aloud. Before Epic 27 the scheduler held one row per `(user, itemType, itemId)`, so rating one skill overwrote
the schedule of another; `CharacterProgress` had no writer at all while two Phase gates read it; and the
product's HSK labels came from a utility that returned 17,034 words at level 6.

## Solution

**Four dimensions, one key.** `SrsCardState.skillDimension` is nullable and joins the unique key. The four
values are closed (`audio_spoken`, `digital_recognition`, `handwriting`, `grammar_usage`); `null` means a legacy
row studied before dimensions existed. The index is `NULLS NOT DISTINCT` — without that clause Postgres treats
`NULL` as distinct and re-admits exactly the duplicate rows the key exists to prevent.

```sql
CREATE UNIQUE INDEX "SrsCardState_userId_itemType_itemId_skillDimension_key"
    ON "SrsCardState"("userId", "itemType", "itemId", "skillDimension") NULLS NOT DISTINCT;
```

Prisma cannot express the clause, so it lives in a hand-written migration and a read-only integration test fails
if it is ever lost. Prisma also cannot put `null` in a compound-unique input, so the legacy row is read with
`findFirst` and written inside a transaction rather than with `upsert`.

**`CharacterProgress` is a projection, not a state layer.** Its fields are recomputed — never incremented — from
the learner's `digital_recognition` rows for the words containing the character, inside the same transaction as
the SRS write. `RecognitionProjection.ts` is the only module allowed to mutate it, and a source scan enforces
that. Parity is exact by construction: the stored row is the same pure function of the same rows.

**One canonical count series, two named syllabuses.** `HSK_COUNTS` holds a recorded cumulative array per
syllabus (indices 7–9 alias the 7–9 band); every getter reads a value and `getNew*` subtracts two values, so a
cumulative number can never be summed again. `HSK_SYLLABUS` (default `2025`) selects the standard; the 2021
draft stays named because the corpus's level tags are derived from it.

**Tags are columns, not metadata.** `Character.isHskHandwritingSubset`, `Word.casualSpokenRank` and
`Word.isFoundationalAnchor` are indexed because epics 35/38 filter on them; Prisma cannot index a JSON path. The
values are **derived** and say so in their data files: the handwriting subset is the L1–2 characters by
`frequencyRank` (the syllabus's own L1–2 writing list is 100 entries but image-only), and the casual rank is a
frequency ordering, never a spoken-corpus measurement.

## Trade-offs

- A nullable unique member costs the atomic `upsert` on the legacy path; that path is one transaction longer and
  only serves pre-Epic-27 item types.
- Recomputing the projection per character per rating is more queries than an increment, and it buys exact
  parity — the property the epic's AC actually asks for.
- The handwriting subset is derived, not official; epic 36 relabels it when the syllabus list is transcribed.

## Where it lives

- Schema: `apps/backend/prisma/schema.prisma` (`SrsCardState`, `PhaseGate`, `LearnerTrackHistory`, `WordHskLevel`)
- Code: `apps/backend/src/modules/review/services/RecognitionProjection.ts`,
  `apps/backend/src/modules/progression/services/LearnerTrackService.ts`,
  `packages/shared-constants/src/{hsk-word-counts,srs,learning-tracks}.js`
- Evidence: `verification-artifacts/epic-27-lexical-mastery-spine.md`
