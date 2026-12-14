---
purpose: "Implementation spec for story 29.1 — the 20-item minimal-pair drill dataset owned by Epic 29, separate from the 6 sandhi TonePair rows"
status: planned
last-verified: 2026-12-14
type: story
---

# Implementation 29-1: 20-Item Minimal-Pair Drill Dataset

> **BR Reference:** [`docs/business-requirements/epic-29-shared-pinyin-tone-gate/story-29-1-minimal-pair-dataset.md`](../../business-requirements/epic-29-shared-pinyin-tone-gate/story-29-1-minimal-pair-dataset.md)
> **Last Updated:** December 14, 2026
> **Status:** planned — blocked on 34 → 31 → Q11

## Technical Scope

Author and seed a 20-item minimal-pair tone-pair drill dataset as inert reference data. The tree today
holds only the **6** sandhi reference rows in `TonePair` (`apps/backend/prisma/schema.prisma:177-187`,
seeded from `content/seed/phase2/tone-pairs.json`, `pair-1`…`pair-6`), which have no drill, score or
audio fields. No 20-item minimal-pair dataset or drill model exists. This story adds the dataset and
its seed path; it adds no scoring, pass or validation logic.

**Files:**

- `content/seed/phase2/` — **NEW** seed file for the 20-item dataset (file name fixed in the
  implementation commit; do not overwrite `tone-pairs.json`)
- `content/seed/manifest.json` — update: manifest entry for the new file
- `apps/backend/prisma/schema.prisma` — update at implementation: reference model/fields for the
  drill items (path fixed at implementation; no scoring fields)
- `apps/backend/prisma/seed.ts` — update: seed the 20 items through the hash-gated pipeline
- `content/seed/phase2/tone-pairs.json` — **untouched** (the 6 sandhi rows stay)

## Implementation Details

### Item shape (planned contract — fields fixed at implementation)

| Field           | Purpose                                                                 |
| --------------- | ----------------------------------------------------------------------- |
| stable id       | stable key for the 20 items (no reuse of `pair-1`…`pair-6`)             |
| pair text       | the two-syllable minimal pair (characters)                              |
| pair pinyin     | dictionary pinyin for each syllable                                     |
| tone pattern    | tone number per syllable (the contrast being drilled)                   |
| audio reference | reference audio for the prompt                                          |
| —               | **no** score, pass/fail or threshold field (scoring belongs to Epic 31) |

### Invariants

- Exactly **20** items; the existing `TonePair` table stays at **6** rows.
- Idempotent seed: a second run inserts nothing.
- The manifest entry agrees with the seeded count (the repo's hash-gated delta sync is the pipeline).
- The gate surface reads the items through a declared path — an existing `ROUTE_PATTERNS` entry or a
  new endpoint declared there in the same commit that adds it.

## Architecture Integration

```
content/seed/phase2/<20-drill dataset>  ──hash-gated seed──►  Postgres (drill items, model fixed at impl)
                                                                    │
                                                                    ▼
                                              Gate scoring orchestrator (29.3) — scores the 20 drills
                                              Gate wizard surface (29.6) — renders the 20 drills
```

The existing tone-pair chain is untouched: `content/seed/phase2/tone-pairs.json` (6 rows) →
`apps/backend/prisma/seed.ts` → Prisma `TonePair` → `FoundationsService.getPinyinTonesPool` →
`GET /v1/foundations/data/pinyin-tones` (route key `foundationsPinyinTones`,
`packages/shared-constants/src/index.js`).

## Technical Challenges & Solutions

**Problem:** Epic 29 depended on Epic 28 for tone-pair data, but Epic 28's completed scope never built a
20-item minimal-pair set and its BR records "No tone-gate code exists (Epic 29)". The only tone pairs
in the tree are 6 sandhi reference rows.
**Solution:** Epic 29 owns the dataset as Story 29.1, as a distinct dataset rather than an extension of
`TonePair`. Owner sign-off on ownership and content authorship remains TBD.

### Doc Truth-Check

- [x] Endpoints match `ROUTE_PATTERNS` in `packages/shared-constants/src/index.js` (path + verb copied
      verbatim) — no new endpoint documented; existing route cited is `foundationsPinyinTones` =
      `/v1/foundations/data/pinyin-tones`
- [x] Feature/module/component names verified against `apps/backend/src/modules/` and
      `apps/frontend/src/features/` — no module named; the data source is the existing seed pipeline
- [x] Data source (static JSON vs Postgres/API) matches the backing service/repository code — seed JSON
      under `content/seed/phase2/` read into Postgres; the 6-row `TonePair` read via Prisma by
      `FoundationsService.getPinyinTonesPool`
- [x] All relative markdown links resolve
- [x] Last Updated / Last Update date is current (same commit as the edit) — 2026-12-14

## Testing Implementation

Planned verification (not yet run — blocked on 34 → 31 → Q11):

| Check                                                         | Result            |
| ------------------------------------------------------------- | ----------------- |
| Seed-file count guard = 20; no scoring fields                 | not run (blocked) |
| Seed test: second run inserts 0; `TonePair` stays 6           | not run (blocked) |
| Manifest entry matches seeded count (hash-gated pipeline)     | not run (blocked) |
| `git diff --exit-code -- content/seed/phase2/tone-pairs.json` | not run (blocked) |
