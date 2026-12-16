---
purpose: "Story 29.1 — the 20-item minimal-pair tone-pair drill dataset owned by Epic 29 as inert reference data"
status: completed
last-verified: 2026-12-14
type: story
---

# Story 29.1: 20-Item Minimal-Pair Drill Dataset

**Last Updated:** December 14, 2026

## Description

**As a** learner,
**I want** 20 minimal-pair tone-pair drills drawn from real two-syllable pairs,
**So that** the gate scores isolated tone pairs rather than connected speech.

## Business Value

The epic's Goal is a foundation of Pinyin initials and finals, the four tones plus neutral, and **20
tone-pair drills as minimal pairs**. Epic 29 originally depended on Epic 28 for "tone-pair and glue-word
data", but Epic 28's completed scope never built a 20-item minimal-pair drill set — its BR records "No
tone-gate code exists (Epic 29)" ([epic-28 README](../epic-28-hsk-dataset/README.md)). The only tone
pairs in the tree are the **6** sandhi reference rows in `TonePair`
(`apps/backend/prisma/schema.prisma:177-187`, seeded from `content/seed/phase2/tone-pairs.json`,
`pair-1`…`pair-6`). They are sandhi examples, carry no drill/score/audio fields, and are not a
20-item drill set.

This story assigns the 20-item dataset to Epic 29 as inert reference data. **Owner sign-off (2026-12-14):**
Epic 29 owns the dataset — `content/seed/phase2/tone-gate-drills.json` (`gate-01`…`gate-20`), Prisma
`ToneGateDrill`, inert with no scoring fields. Content authorship: 20 two-syllable tone-contrast
minimal pairs (same segmental base per syllable within each pair; dictionary pinyin + tone numbers per
syllable; audio reference). The threshold decision is not part of this story (Story 29-2).

## Acceptance Criteria

- [x] A 20-item minimal-pair drill dataset is authored and seeded through the existing hash-gated seed
      pipeline; before this story `TonePair` holds exactly 6 sandhi rows and no tone-pair drill model
      exists. _Verify: count over the seed file and the seeded table = 20; manifest entry present._
      **Verified against the Neon dev branch (2026-12-14):** migration `20261214121000_add_tone_gate_drill`
      applied; seed exit 0; DB query `ToneGateDrill` = 20 and `TonePair` = 6; `manifest.json`
      `phase2["tone-gate-drills.json"].entries` = 20; `db:verify:counts` reports `ToneGateDrill 20`,
      `TonePair 6`, manifest entries 20 (the gate's only ❌ is the pre-existing dev `User` count
      12 vs expected 2); `db:verify:pipeline:phase2` exit 0 (31/31).
- [x] Each item carries the two-syllable pair, its tone pattern per syllable, an audio reference, and a
      stable id; it carries **no scoring fields** (per-drill scoring belongs to Epic 31).
      _Verify: file-shape guard test; no pass/fail field in the model._ **2026-12-14:**
      `scripts/__tests__/tone-gate-drills-seed.test.ts` passes.
- [x] The 6 existing sandhi `TonePair` rows are untouched; the new dataset is not derived from them.
      _Verify: `content/seed/phase2/tone-pairs.json` diff is empty; seed count `TonePair` stays 6._
      **2026-12-14:** file diff empty; guard test pins 6 rows; `EXPECTED_TABLE_COUNTS.TonePair` stays 6.
- [x] Re-running the seed is idempotent (0 inserted on the second run). _Verify: seed output._
      **Verified (2026-12-14, Neon dev branch):** second seed run exit 0 —
      `ToneGateDrill: 0 inserted, 0 updated, 0 reconciled, 20 unchanged`;
      `TonePair: 0 inserted, 0 updated, 0 reconciled, 6 unchanged`; DB-backed integration test
      `tests/integration/tone-gate-seed.test.ts` (with `RUN_DB_WRITE_TESTS=1`) passed 1/1, asserting
      second sync inserted 0 and `ToneGateDrill` = 20, `TonePair` = 6.
- [x] The gate surface reads the 20 items through a declared path: an existing route in `ROUTE_PATTERNS`
      or a new endpoint declared there before documentation. No endpoint is documented that is not in
      `ROUTE_PATTERNS`. _Verify: grep `packages/shared-constants/src/index.js`._ **2026-12-14:**
      `ROUTE_PATTERNS.toneGateDrills = "/v1/tone-gate/drills"` added; `GET /v1/tone-gate/drills` returns
      the 20 drills (hermetic HTTP test passes).
- [x] Content authorship and the decision that Epic 29 owns the dataset are recorded. _Verify:
      BR/owner note in the implementation doc._ **Owner sign-off 2026-12-14** recorded above and in the
      implementation doc.

## Business Rules

1. **Epic 29 owns the 20-item dataset.** Epic 28 never built it and is not reopened.
2. **Inert reference data.** The dataset contains no pass/fail or scoring logic; the scorer is Epic 31.
3. **Exactly 20 items, minimal pairs.** Minimal pairs isolate tone contrast; connected speech and A1/A2
   shadowing/read-aloud are Epic 31's scope.
4. **The sandhi reference rows stay.** `TonePair` (6 rows) is a different dataset and stays untouched.
5. **Data source honesty.** Seeded content lives under `content/seed/phase2/` and is read through
   Prisma; the implementation doc states the path the code actually reads.

## Related Issues

- **Epic 29: Shared Pinyin & Tone Gate** _(link to [`README.md`](README.md))_ (Parent)
- **Story 29.2: `toneGatePassed` Field and `GATE_THRESHOLDS`** _(link to [`story-29-2-tone-gate-field-and-thresholds.md`](story-29-2-tone-gate-field-and-thresholds.md))_ (Successor)
- **Story 29.3: Gate Scoring Orchestrator (No Fallback)** _(link to [`story-29-3-scoring-orchestrator.md`](story-29-3-scoring-orchestrator.md))_ (Consumer — scores the 20 drills)
- **Story 29.6: Gate Wizard Surface** _(link to [`story-29-6-wizard-surface.md`](story-29-6-wizard-surface.md))_ (Consumer — renders the 20 drills)
- **Epic 28: HSK 1–2 + Top 200 Dataset** _(link to [`../epic-28-hsk-dataset/README.md`](../epic-28-hsk-dataset/README.md))_ (Related — did not build this dataset)

## Implementation Status

- **Status**: completed — seed file, manifest, model and endpoint landed 2026-12-14; seeded-table
  count = 20 (AC1) and seed idempotency (AC4) verified against the Neon dev branch 2026-12-14
  (`prisma migrate deploy`, seed run + second run, DB counts, `db:verify:counts`,
  `db:verify:pipeline:phase2`, DB integration test).
- **PR**: #71
- **Merge Date**: 2026-12-15
- **Key Commit**: b08577f4 — `feat(story-29-1): add 20-item tone-gate minimal-pair dataset`; fixes
  `684b9b8a` — `fix(story-29-1): test drill migration and pipeline counting`; verification
  `b1f61ef3` — `docs(story-29-1): record dev-db seed verification` (`2716aadf` is Story 29-2's
  verification commit)
